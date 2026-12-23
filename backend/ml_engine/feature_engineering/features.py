import numpy as np
import pandas as pd

PROJECT_TYPE_MAP = {
    "commercial": 0, "residential": 1, "industrial": 2,
    "infrastructure": 3, "mixed_use": 4, "healthcare": 5, "educational": 6,
}


def engineer_cost_features(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["project_type_enc"] = out["project_type"].astype(str).str.lower().map(PROJECT_TYPE_MAP).fillna(0)
    out["spend_ratio"] = out["historical_expenditure"] / np.maximum(out["initial_budget"], 1.0)
    out["progress_ratio"] = np.maximum(out["progress_percent"] / 100.0, 0.05)
    out["burn_rate_gap"] = out["spend_ratio"] - (out["progress_percent"] / 100.0)
    out["budget_per_sqft"] = out["initial_budget"] / np.maximum(out["area_sqft"], 1.0)
    out["cost_pressure_index"] = out["material_price_index"] * (1.0 + out["scope_changes"] * 0.08)
    return out


def engineer_delay_features(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["progress_gap"] = out["planned_progress"] - out["current_progress"]
    out["milestone_completion_ratio"] = out["milestones_completed"] / np.maximum(out["milestones_total"], 1.0)
    out["resource_risk_index"] = (1.0 - out["labour_availability"]) * 0.5 + out["material_shortage_score"] * 0.5
    out["downtime_per_duration"] = out["equipment_downtime_hours"] / np.maximum(out["duration_days"], 1.0)
    return out
