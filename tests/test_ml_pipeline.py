"""
Pure unit tests for the local BuildIntel ML engine (preprocessing, features,
dataset validation, evaluation metrics, and human-readable explainability).
"""

import numpy as np
import pandas as pd

from ml_engine.datasets.generator import validate_uploaded_dataset
from ml_engine.evaluation.metrics import classification_metrics, regression_metrics
from ml_engine.explainability.explainer import explain_cost_overrun, explain_delay
from ml_engine.feature_engineering.features import engineer_cost_features, engineer_delay_features
from ml_engine.preprocessing.cleaner import clean_dataframe


def test_clean_dataframe_imputes_nulls_and_normalizes_categories():
    df = pd.DataFrame({
        "initial_budget": [1000.0, np.nan, 1200.0, 1100.0],
        "project_type": ["Commercial", None, "INDUSTRIAL", "residential"],
    })
    cleaned = clean_dataframe(df, ["initial_budget"], ["project_type"])
    assert cleaned["initial_budget"].isnull().sum() == 0
    assert list(cleaned["project_type"]) == ["commercial", "commercial", "industrial", "residential"]


def test_engineer_cost_features_computes_burn_gap():
    df = pd.DataFrame([{
        "project_type": "healthcare",
        "initial_budget": 1000000.0,
        "historical_expenditure": 650000.0,
        "progress_percent": 50.0,
        "area_sqft": 10000.0,
        "material_price_index": 1.15,
        "scope_changes": 2,
    }])
    out = engineer_cost_features(df)
    assert out["project_type_enc"].iloc[0] == 5
    assert round(float(out["burn_rate_gap"].iloc[0]), 2) == 0.15
    assert round(float(out["budget_per_sqft"].iloc[0]), 1) == 100.0


def test_engineer_delay_features_computes_progress_gap_and_risk():
    df = pd.DataFrame([{
        "planned_progress": 70.0,
        "current_progress": 52.0,
        "milestones_completed": 3,
        "milestones_total": 6,
        "labour_availability": 0.7,
        "material_shortage_score": 0.5,
        "equipment_downtime_hours": 30.0,
        "duration_days": 300.0,
    }])
    out = engineer_delay_features(df)
    assert float(out["progress_gap"].iloc[0]) == 18.0
    assert float(out["milestone_completion_ratio"].iloc[0]) == 0.5
    assert round(float(out["resource_risk_index"].iloc[0]), 2) == 0.4


def test_validate_uploaded_dataset_catches_missing_cols_and_short_files():
    bad_df = pd.DataFrame({"wrong_col": [1, 2, 3]})
    report = validate_uploaded_dataset(bad_df, "cost_overrun")
    assert report["valid"] is False
    assert "initial_budget" in report["missing_required_columns"]

    good_df = pd.DataFrame({
        "initial_budget": np.linspace(1e5, 2e6, 25),
        "duration_days": np.linspace(100, 500, 25),
        "area_sqft": np.linspace(5000, 50000, 25),
        "final_cost": np.linspace(1.1e5, 2.2e6, 25),
    })
    ok = validate_uploaded_dataset(good_df, "cost_overrun")
    assert ok["valid"] is True
    assert ok["row_count"] == 25


def test_metrics_and_explainers():
    reg = regression_metrics([10, 20, 30], [11, 19, 31])
    assert reg["mae"] == 1.0 and reg["r2"] > 0.98

    cls = classification_metrics([0, 1, 1, 0], [0, 1, 1, 0], average="binary")
    assert cls["accuracy"] == 1.0 and cls["f1_score"] == 1.0

    c_factors, c_recs = explain_cost_overrun(
        {"spend_ratio": 0.72, "progress_percent": 50, "material_price_index": 1.2, "scope_changes": 3, "resource_utilization": 0.65},
        overrun_pct=18.5,
        risk_prob=0.86,
    )
    assert len(c_factors) >= 3 and len(c_recs) >= 3

    d_factors, d_recs = explain_delay(
        {"planned_progress": 65, "current_progress": 42, "labour_availability": 0.68, "material_shortage_score": 0.55, "equipment_downtime_hours": 55, "weather_delay_days": 8},
        delay_days=34,
    )
    assert len(d_factors) >= 4 and len(d_recs) >= 4
