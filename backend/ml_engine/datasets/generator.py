"""
Synthetic Dataset Generator (Clearly Labeled Development Data)
Generates realistic construction datasets for initial ML model training, evaluation, and testing.
NEVER presented as verified real-world results.
"""

from pathlib import Path
import numpy as np
import pandas as pd

PROJECT_TYPES = ["commercial", "residential", "industrial", "infrastructure", "mixed_use", "healthcare", "educational"]
TYPE_COST_MULT = {
    "commercial": 1.08, "residential": 0.96, "industrial": 1.12,
    "infrastructure": 1.18, "mixed_use": 1.06, "healthcare": 1.24, "educational": 1.02,
}


def generate_synthetic_datasets(output_dir: Path, n_samples: int = 850, seed: int = 42) -> dict[str, Path]:
    rng = np.random.default_rng(seed)
    output_dir.mkdir(parents=True, exist_ok=True)

    # 1. Cost Overrun Dataset
    project_type = rng.choice(PROJECT_TYPES, size=n_samples)
    type_mult = np.array([TYPE_COST_MULT[t] for t in project_type])
    area_sqft = rng.uniform(4000, 180000, size=n_samples)
    duration_days = np.clip((area_sqft / 220) + rng.normal(120, 45, size=n_samples), 90, 900)
    initial_budget = area_sqft * rng.uniform(145, 310, size=n_samples) * type_mult
    material_price_index = rng.uniform(0.92, 1.38, size=n_samples)
    labour_expense_ratio = rng.uniform(0.20, 0.42, size=n_samples)
    equipment_expense_ratio = rng.uniform(0.08, 0.24, size=n_samples)
    progress_percent = rng.uniform(15, 95, size=n_samples)
    historical_spend_ratio = np.clip(
        (progress_percent / 100.0) * rng.uniform(0.86, 1.34, size=n_samples), 0.08, 1.48
    )
    resource_utilization = rng.uniform(0.45, 0.98, size=n_samples)
    scope_changes = rng.poisson(2.1, size=n_samples)

    overrun_pct = (
        (material_price_index - 1.0) * 42
        + (historical_spend_ratio - (progress_percent / 100.0)) * 58
        + (scope_changes * 2.8)
        + np.maximum(0, 0.72 - resource_utilization) * 28
        + (type_mult - 1.0) * 22
        + (labour_expense_ratio - 0.28) * 18
        + rng.normal(0, 4.2, size=n_samples)
    )
    overrun_pct = np.clip(overrun_pct, -12.0, 58.0)
    final_cost = initial_budget * (1 + overrun_pct / 100.0)
    is_overrun = (overrun_pct > 5.0).astype(int)

    cost_df = pd.DataFrame({
        "project_type": project_type,
        "initial_budget": np.round(initial_budget, 2),
        "duration_days": np.round(duration_days).astype(int),
        "area_sqft": np.round(area_sqft, 1),
        "material_price_index": np.round(material_price_index, 3),
        "labour_expense_ratio": np.round(labour_expense_ratio, 3),
        "equipment_expense_ratio": np.round(equipment_expense_ratio, 3),
        "progress_percent": np.round(progress_percent, 1),
        "historical_expenditure": np.round(initial_budget * historical_spend_ratio, 2),
        "resource_utilization": np.round(resource_utilization, 3),
        "scope_changes": scope_changes,
        "final_cost": np.round(final_cost, 2),
        "overrun_percent": np.round(overrun_pct, 2),
        "is_overrun": is_overrun,
        "data_source": "synthetic_development",
    })
    cost_path = output_dir / "synthetic_cost_overrun.csv"
    cost_df.to_csv(cost_path, index=False)

    # 2. Construction Delay Dataset
    milestones_total = rng.integers(5, 18, size=n_samples)
    milestones_done = np.clip(np.round(milestones_total * rng.uniform(0.15, 0.95, size=n_samples)), 0, milestones_total)
    current_progress = rng.uniform(10, 95, size=n_samples)
    planned_progress = np.clip(current_progress + rng.normal(6, 12, size=n_samples), 10, 100)
    labour_availability = rng.uniform(0.50, 1.0, size=n_samples)
    material_shortage_score = rng.uniform(0.0, 1.0, size=n_samples)
    equipment_downtime_hours = np.clip(rng.exponential(28, size=n_samples), 0, 260)
    historical_delay_days = np.clip(rng.exponential(9, size=n_samples), 0, 65)
    weather_delay_days = np.clip(rng.poisson(4.5, size=n_samples), 0, 40)

    delay_days = (
        np.maximum(0, planned_progress - current_progress) * 2.1
        + (1 - labour_availability) * 44
        + material_shortage_score * 32
        + equipment_downtime_hours * 0.14
        + historical_delay_days * 0.42
        + weather_delay_days * 1.1
        + rng.normal(0, 5.5, size=n_samples)
    )
    delay_days = np.clip(delay_days, 0, 180)
    delay_risk_class = np.where(delay_days < 7, 0, np.where(delay_days < 21, 1, np.where(delay_days < 45, 2, 3)))

    delay_df = pd.DataFrame({
        "duration_days": np.round(duration_days).astype(int),
        "milestones_total": milestones_total,
        "milestones_completed": milestones_done.astype(int),
        "current_progress": np.round(current_progress, 1),
        "planned_progress": np.round(planned_progress, 1),
        "labour_availability": np.round(labour_availability, 3),
        "material_shortage_score": np.round(material_shortage_score, 3),
        "equipment_downtime_hours": np.round(equipment_downtime_hours, 1),
        "historical_delay_days": np.round(historical_delay_days, 1),
        "weather_delay_days": weather_delay_days,
        "delay_days": np.round(delay_days, 1),
        "delay_risk_class": delay_risk_class,
        "data_source": "synthetic_development",
    })
    delay_path = output_dir / "synthetic_delay.csv"
    delay_df.to_csv(delay_path, index=False)

    # 3. Material Demand Dataset
    remaining_progress = 100.0 - current_progress
    floors = np.clip(np.round(area_sqft / 12000) + rng.integers(0, 4, size=n_samples), 1, 45)
    # Realistic demand per remaining 30-day window
    cement_bags = np.clip((area_sqft * 0.42 * (remaining_progress / 100.0) * 0.25) * rng.uniform(0.85, 1.18, size=n_samples), 40, 60000)
    steel_tons = np.clip((area_sqft * 0.0042 * (remaining_progress / 100.0) * 0.25) * rng.uniform(0.84, 1.2, size=n_samples), 1, 900)
    sand_m3 = np.clip((area_sqft * 0.045 * (remaining_progress / 100.0) * 0.25) * rng.uniform(0.82, 1.18, size=n_samples), 10, 9000)
    bricks_units = np.clip((area_sqft * 7.8 * (remaining_progress / 100.0) * 0.22) * rng.uniform(0.82, 1.22, size=n_samples), 500, 900000)

    mat_df = pd.DataFrame({
        "project_type": project_type,
        "area_sqft": np.round(area_sqft, 1),
        "floors": floors.astype(int),
        "current_progress": np.round(current_progress, 1),
        "duration_days": np.round(duration_days).astype(int),
        "cement_bags_demand": np.round(cement_bags, 0),
        "steel_tons_demand": np.round(steel_tons, 2),
        "sand_m3_demand": np.round(sand_m3, 1),
        "bricks_units_demand": np.round(bricks_units, 0),
        "data_source": "synthetic_development",
    })
    mat_path = output_dir / "synthetic_material_demand.csv"
    mat_df.to_csv(mat_path, index=False)

    # 4. Labour Requirement Dataset
    phase_factor = np.where(current_progress < 20, 0.72, np.where(current_progress < 70, 1.25, 0.85))
    required_workers = np.clip(
        (area_sqft / 1600) * phase_factor * np.clip(300 / duration_days, 0.6, 1.8) * rng.uniform(0.88, 1.15, size=n_samples),
        8, 420
    )
    labour_df = pd.DataFrame({
        "project_type": project_type,
        "area_sqft": np.round(area_sqft, 1),
        "floors": floors.astype(int),
        "current_progress": np.round(current_progress, 1),
        "duration_days": np.round(duration_days).astype(int),
        "schedule_pressure": np.round(np.maximum(0, planned_progress - current_progress) / 100.0, 3),
        "required_workers": np.round(required_workers).astype(int),
        "data_source": "synthetic_development",
    })
    labour_path = output_dir / "synthetic_labour.csv"
    labour_df.to_csv(labour_path, index=False)

    # 5. Equipment Utilization Dataset
    assigned_machines = rng.integers(2, 22, size=n_samples)
    site_workers = np.round(required_workers * rng.uniform(0.65, 1.1, size=n_samples)).astype(int)
    eq_downtime = np.clip(rng.exponential(20, size=n_samples), 0, 180)
    util_pct = np.clip(
        52
        + (resource_utilization * 35)
        + np.minimum(site_workers / (assigned_machines * 8), 1.5) * 14
        - (eq_downtime * 0.24)
        - np.abs(current_progress - 50) * 0.18
        + rng.normal(0, 5.2, size=n_samples),
        18, 98
    )
    eq_df = pd.DataFrame({
        "project_type": project_type,
        "area_sqft": np.round(area_sqft, 1),
        "assigned_machines": assigned_machines,
        "site_workers": site_workers,
        "current_progress": np.round(current_progress, 1),
        "downtime_hours": np.round(eq_downtime, 1),
        "planned_hours_per_day": np.round(rng.uniform(6, 12, size=n_samples), 1),
        "active_hours_ratio": np.round(resource_utilization, 3),
        "utilization_percent": np.round(util_pct, 1),
        "data_source": "synthetic_development",
    })
    eq_path = output_dir / "synthetic_equipment.csv"
    eq_df.to_csv(eq_path, index=False)

    return {
        "cost_overrun": cost_path,
        "delay": delay_path,
        "material_demand": mat_path,
        "labour_requirement": labour_path,
        "equipment_utilization": eq_path,
    }


def validate_uploaded_dataset(df: pd.DataFrame, model_type: str) -> dict:
    required_cols = {
        "cost_overrun": ["initial_budget", "duration_days", "area_sqft", "final_cost"],
        "delay": ["duration_days", "current_progress", "planned_progress", "delay_days"],
        "material_demand": ["area_sqft", "current_progress", "cement_bags_demand"],
        "labour_requirement": ["area_sqft", "current_progress", "required_workers"],
        "equipment_utilization": ["assigned_machines", "site_workers", "utilization_percent"],
    }
    needed = required_cols.get(model_type, [])
    missing = [c for c in needed if c not in df.columns]
    null_counts = {k: int(v) for k, v in df.isnull().sum().to_dict().items() if v > 0}
    return {
        "valid": len(missing) == 0 and len(df) >= 20,
        "row_count": int(len(df)),
        "columns": list(df.columns),
        "missing_required_columns": missing,
        "null_counts": null_counts,
        "warnings": ["Dataset should contain at least 20 rows for reliable training."] if len(df) < 20 else [],
    }
