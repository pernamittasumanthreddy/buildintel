"""
Local ML Training Pipeline for BuildIntel
Trains all 5 construction intelligence models using Scikit-learn, XGBoost, Pandas, NumPy, and Joblib.
Saves artifacts + evaluation metrics + feature importances locally under ml_engine/saved_models/.
"""

import json
from datetime import datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

try:
    from xgboost import XGBRegressor
    HAS_XGB = True
except Exception:
    HAS_XGB = False

from ml_engine.datasets.generator import generate_synthetic_datasets
from ml_engine.evaluation.metrics import classification_metrics, regression_metrics
from ml_engine.feature_engineering.features import (
    PROJECT_TYPE_MAP,
    engineer_cost_features,
    engineer_delay_features,
)
from ml_engine.preprocessing.cleaner import clean_dataframe


def _extract_importance(model, feature_names: list[str]) -> dict:
    if hasattr(model, "feature_importances_"):
        raw = model.feature_importances_
    elif hasattr(model, "named_steps") and hasattr(model.named_steps.get("clf"), "coef_"):
        raw = np.abs(model.named_steps["clf"].coef_[0])
    else:
        return {}
    total = float(np.sum(raw)) or 1.0
    pairs = sorted(
        [(name, round(float(val) / total, 4)) for name, val in zip(feature_names, raw)],
        key=lambda x: x[1],
        reverse=True,
    )
    return dict(pairs[:10])


def train_all_models(datasets_dir: Path, saved_dir: Path, data_source: str = "synthetic_development") -> list[dict]:
    saved_dir.mkdir(parents=True, exist_ok=True)
    datasets_dir.mkdir(parents=True, exist_ok=True)

    # Ensure datasets exist and match latest feature schema
    if (
        not (datasets_dir / "synthetic_cost_overrun.csv").exists()
        or "active_hours_ratio" not in pd.read_csv(datasets_dir / "synthetic_equipment.csv", nrows=1).columns
    ):
        paths = generate_synthetic_datasets(datasets_dir)
    else:
        paths = {
            "cost_overrun": datasets_dir / "synthetic_cost_overrun.csv",
            "delay": datasets_dir / "synthetic_delay.csv",
            "material_demand": datasets_dir / "synthetic_material_demand.csv",
            "labour_requirement": datasets_dir / "synthetic_labour.csv",
            "equipment_utilization": datasets_dir / "synthetic_equipment.csv",
        }

    version_tag = f"v{datetime.utcnow().strftime('%Y%m%d%H%M')}"
    results = []

    # --- 1. Cost Overrun Prediction (Regressor + Classifier) ---
    df = pd.read_csv(paths["cost_overrun"])
    num_cols = [
        "initial_budget", "duration_days", "area_sqft", "material_price_index",
        "labour_expense_ratio", "equipment_expense_ratio", "progress_percent",
        "historical_expenditure", "resource_utilization", "scope_changes",
        "overrun_percent", "is_overrun",
    ]
    df = clean_dataframe(df, num_cols, ["project_type"])
    df = engineer_cost_features(df)

    cost_features = [
        "project_type_enc", "initial_budget", "duration_days", "area_sqft",
        "material_price_index", "labour_expense_ratio", "equipment_expense_ratio",
        "progress_percent", "historical_expenditure", "resource_utilization",
        "scope_changes", "spend_ratio", "burn_rate_gap", "budget_per_sqft", "cost_pressure_index",
    ]
    X = df[cost_features]
    y_reg = df["overrun_percent"]
    y_cls = df["is_overrun"].astype(int)

    X_train, X_test, yr_train, yr_test, yc_train, yc_test = train_test_split(
        X, y_reg, y_cls, test_size=0.2, random_state=42
    )

    if HAS_XGB:
        reg = XGBRegressor(n_estimators=180, max_depth=5, learning_rate=0.06, random_state=42, verbosity=0)
        algo_name = "XGBoost Regressor + Logistic Regression Classifier"
    else:
        reg = RandomForestRegressor(n_estimators=160, max_depth=12, random_state=42)
        algo_name = "Random Forest Regressor + Logistic Regression Classifier"
    reg.fit(X_train, yr_train)
    reg_metrics = regression_metrics(yr_test, reg.predict(X_test))

    clf = Pipeline([("scaler", StandardScaler()), ("clf", LogisticRegression(max_iter=1000, random_state=42))])
    clf.fit(X_train, yc_train)
    cls_metrics = classification_metrics(yc_test, clf.predict(X_test), average="binary")

    artifact = saved_dir / "cost_overrun.joblib"
    joblib.dump({"regressor": reg, "classifier": clf, "features": cost_features}, artifact)
    results.append({
        "model_type": "cost_overrun",
        "version": version_tag,
        "algorithm": algo_name,
        "artifact_path": str(artifact),
        "data_source": data_source,
        "training_samples": len(df),
        "metrics": {"regression": reg_metrics, "classification": cls_metrics},
        "feature_importance": _extract_importance(reg, cost_features),
        "limitations": (
            "Trained on clearly labeled synthetic development data (850 simulated projects). "
            "Predictions estimate trends only and should be retrained with verified historical records before contractual use."
        ),
    })

    # --- 2. Construction Delay Prediction ---
    df = pd.read_csv(paths["delay"])
    delay_num = [
        "duration_days", "milestones_total", "milestones_completed", "current_progress",
        "planned_progress", "labour_availability", "material_shortage_score",
        "equipment_downtime_hours", "historical_delay_days", "weather_delay_days",
        "delay_days", "delay_risk_class",
    ]
    df = clean_dataframe(df, delay_num)
    df = engineer_delay_features(df)
    delay_features = [
        "duration_days", "milestones_total", "milestones_completed", "current_progress",
        "planned_progress", "labour_availability", "material_shortage_score",
        "equipment_downtime_hours", "historical_delay_days", "weather_delay_days",
        "progress_gap", "milestone_completion_ratio", "resource_risk_index", "downtime_per_duration",
    ]
    X = df[delay_features]
    yr = df["delay_days"]
    yc = df["delay_risk_class"].astype(int)
    X_train, X_test, yr_train, yr_test, yc_train, yc_test = train_test_split(X, yr, yc, test_size=0.2, random_state=42)

    d_reg = RandomForestRegressor(n_estimators=160, max_depth=12, random_state=42)
    d_reg.fit(X_train, yr_train)
    d_clf = RandomForestClassifier(n_estimators=140, max_depth=10, random_state=42)
    d_clf.fit(X_train, yc_train)

    artifact = saved_dir / "delay.joblib"
    joblib.dump({"regressor": d_reg, "classifier": d_clf, "features": delay_features}, artifact)
    results.append({
        "model_type": "delay",
        "version": version_tag,
        "algorithm": "Random Forest Regressor + Random Forest Classifier",
        "artifact_path": str(artifact),
        "data_source": data_source,
        "training_samples": len(df),
        "metrics": {
            "regression": regression_metrics(yr_test, d_reg.predict(X_test)),
            "classification": classification_metrics(yc_test, d_clf.predict(X_test)),
        },
        "feature_importance": _extract_importance(d_reg, delay_features),
        "limitations": "Uses manually entered weather delays and synthetic historical baseline schedules. No external weather API is used.",
    })

    # --- 3. Material Demand Forecasting (Multi-output) ---
    df = pd.read_csv(paths["material_demand"])
    mat_num = ["area_sqft", "floors", "current_progress", "duration_days", "cement_bags_demand", "steel_tons_demand", "sand_m3_demand", "bricks_units_demand"]
    df = clean_dataframe(df, mat_num, ["project_type"])
    df["project_type_enc"] = df["project_type"].map(PROJECT_TYPE_MAP).fillna(0)
    mat_features = ["project_type_enc", "area_sqft", "floors", "current_progress", "duration_days"]
    mat_targets = ["cement_bags_demand", "steel_tons_demand", "sand_m3_demand", "bricks_units_demand"]
    X_train, X_test, y_train, y_test = train_test_split(df[mat_features], df[mat_targets], test_size=0.2, random_state=42)

    m_reg = RandomForestRegressor(n_estimators=140, max_depth=12, random_state=42)
    m_reg.fit(X_train, y_train)
    preds = m_reg.predict(X_test)
    per_target = {col: regression_metrics(y_test[col], preds[:, idx]) for idx, col in enumerate(mat_targets)}

    artifact = saved_dir / "material_demand.joblib"
    joblib.dump({"regressor": m_reg, "features": mat_features, "targets": mat_targets}, artifact)
    results.append({
        "model_type": "material_demand",
        "version": version_tag,
        "algorithm": "Multi-Output Random Forest Regressor",
        "artifact_path": str(artifact),
        "data_source": data_source,
        "training_samples": len(df),
        "metrics": {"regression": per_target["cement_bags_demand"], "per_material": per_target},
        "feature_importance": _extract_importance(m_reg, mat_features),
        "limitations": "Forecasts 30-day rolling quantities from parametric synthetic construction ratios. Calibrate against actual BOQ consumption logs.",
    })

    # --- 4. Labour Requirement Prediction ---
    df = pd.read_csv(paths["labour_requirement"])
    lab_num = ["area_sqft", "floors", "current_progress", "duration_days", "schedule_pressure", "required_workers"]
    df = clean_dataframe(df, lab_num, ["project_type"])
    df["project_type_enc"] = df["project_type"].map(PROJECT_TYPE_MAP).fillna(0)
    lab_features = ["project_type_enc", "area_sqft", "floors", "current_progress", "duration_days", "schedule_pressure"]
    X_train, X_test, y_train, y_test = train_test_split(df[lab_features], df["required_workers"], test_size=0.2, random_state=42)

    l_reg = RandomForestRegressor(n_estimators=140, max_depth=12, random_state=42)
    l_reg.fit(X_train, y_train)
    artifact = saved_dir / "labour_requirement.joblib"
    joblib.dump({"regressor": l_reg, "features": lab_features}, artifact)
    results.append({
        "model_type": "labour_requirement",
        "version": version_tag,
        "algorithm": "Random Forest Regressor",
        "artifact_path": str(artifact),
        "data_source": data_source,
        "training_samples": len(df),
        "metrics": {"regression": regression_metrics(y_test, l_reg.predict(X_test))},
        "feature_importance": _extract_importance(l_reg, lab_features),
        "limitations": "Estimates aggregate site headcount across phases using synthetic productivity curves.",
    })

    # --- 5. Equipment Utilization Prediction ---
    df = pd.read_csv(paths["equipment_utilization"])
    eq_num = [
        "area_sqft", "assigned_machines", "site_workers", "current_progress",
        "downtime_hours", "planned_hours_per_day", "active_hours_ratio", "utilization_percent",
    ]
    df = clean_dataframe(df, eq_num, ["project_type"])
    df["project_type_enc"] = df["project_type"].map(PROJECT_TYPE_MAP).fillna(0)
    df["workers_per_machine"] = df["site_workers"] / np.maximum(df["assigned_machines"], 1.0)
    eq_features = [
        "project_type_enc", "area_sqft", "assigned_machines", "site_workers",
        "current_progress", "downtime_hours", "planned_hours_per_day",
        "active_hours_ratio", "workers_per_machine",
    ]
    X_train, X_test, y_train, y_test = train_test_split(df[eq_features], df["utilization_percent"], test_size=0.2, random_state=42)

    e_reg = RandomForestRegressor(n_estimators=140, max_depth=12, random_state=42)
    e_reg.fit(X_train, y_train)
    artifact = saved_dir / "equipment_utilization.joblib"
    joblib.dump({"regressor": e_reg, "features": eq_features}, artifact)
    results.append({
        "model_type": "equipment_utilization",
        "version": version_tag,
        "algorithm": "Random Forest Regressor",
        "artifact_path": str(artifact),
        "data_source": data_source,
        "training_samples": len(df),
        "metrics": {"regression": regression_metrics(y_test, e_reg.predict(X_test))},
        "feature_importance": _extract_importance(e_reg, eq_features),
        "limitations": "Simulated fleet utilization model. Retrain with telematics and daily operator logs for site-specific accuracy.",
    })

    with open(saved_dir / "training_summary.json", "w") as f:
        json.dump(results, f, indent=2)

    return results
