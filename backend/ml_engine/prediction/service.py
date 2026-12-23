"""Runtime ML inference service with automatic artifact loading and DB persistence."""

from datetime import date, timedelta
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from django.conf import settings

from ml_engine.explainability.explainer import explain_cost_overrun, explain_delay
from ml_engine.feature_engineering.features import (
    PROJECT_TYPE_MAP,
    engineer_cost_features,
    engineer_delay_features,
)
from ml_engine.models import MLModelVersion, Prediction

SAVED_DIR = Path(settings.ML_SAVED_MODELS_DIR)
_CACHE: dict[str, dict] = {}


def _load_bundle(model_type: str) -> dict:
    if model_type in _CACHE:
        return _CACHE[model_type]
    path = SAVED_DIR / f"{model_type}.joblib"
    if not path.exists():
        from ml_engine.training.trainer import train_all_models
        train_all_models(Path(settings.ML_DATASETS_DIR), SAVED_DIR)
    bundle = joblib.load(path)
    _CACHE[model_type] = bundle
    return bundle


def clear_model_cache():
    _CACHE.clear()


def _active_version(model_type: str):
    return MLModelVersion.objects.filter(model_type=model_type, is_active=True).first()


def predict_cost_overrun(payload: dict, user, project=None) -> Prediction:
    bundle = _load_bundle("cost_overrun")
    initial_budget = float(payload.get("initial_budget", project.estimated_budget if project else 1000000))
    row = {
        "project_type": payload.get("project_type", project.project_type if project else "commercial"),
        "initial_budget": max(initial_budget, 1.0),
        "duration_days": float(payload.get("duration_days", project.estimated_duration_days if project else 365)),
        "area_sqft": float(payload.get("area_sqft", project.area_sqft if project else 25000)),
        "material_price_index": float(payload.get("material_price_index", 1.08)),
        "labour_expense_ratio": float(payload.get("labour_expense_ratio", 0.30)),
        "equipment_expense_ratio": float(payload.get("equipment_expense_ratio", 0.14)),
        "progress_percent": float(payload.get("progress_percent", project.completion_percent if project else 45)),
        "historical_expenditure": float(payload.get("historical_expenditure", initial_budget * 0.5)),
        "resource_utilization": float(payload.get("resource_utilization", 0.78)),
        "scope_changes": int(payload.get("scope_changes", 2)),
    }
    df = engineer_cost_features(pd.DataFrame([row]))
    X = df[bundle["features"]]
    overrun_pct = float(bundle["regressor"].predict(X)[0])
    overrun_prob = float(bundle["classifier"].predict_proba(X)[0][1])
    predicted_final_cost = round(row["initial_budget"] * (1 + overrun_pct / 100.0), 2)
    deviation = round(predicted_final_cost - row["initial_budget"], 2)

    if overrun_prob >= 0.8 or overrun_pct >= 20:
        risk = "critical"
    elif overrun_prob >= 0.55 or overrun_pct >= 10:
        risk = "high"
    elif overrun_prob >= 0.3 or overrun_pct >= 4:
        risk = "medium"
    else:
        risk = "low"

    enriched = {**row, "spend_ratio": float(df["spend_ratio"].iloc[0])}
    factors, recs = explain_cost_overrun(enriched, overrun_pct, overrun_prob)
    output = {
        "initial_budget": row["initial_budget"],
        "predicted_final_cost": predicted_final_cost,
        "expected_cost_deviation": deviation,
        "overrun_percent": round(overrun_pct, 2),
        "overrun_probability": round(overrun_prob, 4),
        "overrun_probability_percent": round(overrun_prob * 100, 1),
        "risk_level": risk,
        "data_source": "synthetic_development",
    }
    summary = f"Predicted final cost ${predicted_final_cost:,.0f} ({overrun_pct:+.1f}% vs budget, {round(overrun_prob*100)}% overrun risk)."
    return Prediction.objects.create(
        organization=user.organization,
        project=project,
        model_version=_active_version("cost_overrun"),
        requested_by=user,
        model_type="cost_overrun",
        input_features=row,
        output_data=output,
        predicted_value=predicted_final_cost,
        confidence_score=round(overrun_prob, 4),
        risk_level=risk,
        contributing_factors=factors,
        recommendations=recs,
        summary=summary,
    )


def predict_delay(payload: dict, user, project=None) -> Prediction:
    bundle = _load_bundle("delay")
    row = {
        "duration_days": float(payload.get("duration_days", project.estimated_duration_days if project else 300)),
        "milestones_total": int(payload.get("milestones_total", project.milestones.count() if project else 8) or 8),
        "milestones_completed": int(payload.get("milestones_completed", project.milestones.filter(status="completed").count() if project else 3)),
        "current_progress": float(payload.get("current_progress", project.completion_percent if project else 45)),
        "planned_progress": float(payload.get("planned_progress", project.planned_progress_percent if project else 55)),
        "labour_availability": float(payload.get("labour_availability", 0.85)),
        "material_shortage_score": float(payload.get("material_shortage_score", 0.25)),
        "equipment_downtime_hours": float(payload.get("equipment_downtime_hours", 24)),
        "historical_delay_days": float(payload.get("historical_delay_days", 6)),
        "weather_delay_days": int(payload.get("weather_delay_days", project.weather_delay_days if project else 3)),
    }
    df = engineer_delay_features(pd.DataFrame([row]))
    X = df[bundle["features"]]
    delay_days = max(0.0, float(bundle["regressor"].predict(X)[0]))
    probs = bundle["classifier"].predict_proba(X)[0]
    risk_idx = int(np.argmax(probs))
    risk_labels = ["low", "medium", "high", "critical"]
    risk = risk_labels[min(risk_idx, 3)]
    base_date = project.expected_completion_date if project else date.today() + timedelta(days=int(row["duration_days"]))
    predicted_completion = base_date + timedelta(days=round(delay_days))

    factors, recs = explain_delay(row, delay_days)
    output = {
        "estimated_delay_days": round(delay_days, 1),
        "predicted_completion_date": predicted_completion.isoformat(),
        "baseline_completion_date": base_date.isoformat(),
        "risk_level": risk,
        "risk_confidence": round(float(np.max(probs)), 3),
        "data_source": "synthetic_development",
    }
    summary = f"Estimated delay of {round(delay_days)} days ({risk.title()} risk); projected finish {predicted_completion.isoformat()}."
    return Prediction.objects.create(
        organization=user.organization,
        project=project,
        model_version=_active_version("delay"),
        requested_by=user,
        model_type="delay",
        input_features=row,
        output_data=output,
        predicted_value=round(delay_days, 1),
        confidence_score=round(float(np.max(probs)), 3),
        risk_level=risk,
        contributing_factors=factors,
        recommendations=recs,
        summary=summary,
    )


def predict_resources(payload: dict, user, project=None) -> Prediction:
    m_bundle = _load_bundle("material_demand")
    l_bundle = _load_bundle("labour_requirement")
    e_bundle = _load_bundle("equipment_utilization")

    p_type = payload.get("project_type", project.project_type if project else "commercial")
    row = {
        "project_type_enc": PROJECT_TYPE_MAP.get(str(p_type).lower(), 0),
        "area_sqft": float(payload.get("area_sqft", project.area_sqft if project else 30000)),
        "floors": int(payload.get("floors", project.floors if project else 4)),
        "current_progress": float(payload.get("current_progress", project.completion_percent if project else 45)),
        "duration_days": float(payload.get("duration_days", project.estimated_duration_days if project else 300)),
        "schedule_pressure": float(payload.get("schedule_pressure", 0.08)),
        "assigned_machines": int(payload.get("assigned_machines", 6)),
        "site_workers": int(payload.get("site_workers", 45)),
        "downtime_hours": float(payload.get("downtime_hours", 16)),
        "planned_hours_per_day": float(payload.get("planned_hours_per_day", 8.5)),
        "active_hours_ratio": float(payload.get("active_hours_ratio", 0.78)),
        "workers_per_machine": float(payload.get("site_workers", 45)) / max(int(payload.get("assigned_machines", 6)), 1),
    }
    df = pd.DataFrame([row])
    mat_pred = m_bundle["regressor"].predict(df[m_bundle["features"]])[0]
    workers_needed = max(5, round(float(l_bundle["regressor"].predict(df[l_bundle["features"]])[0])))
    eq_util = float(np.clip(e_bundle["regressor"].predict(df[e_bundle["features"]])[0], 10, 99))

    # Compare predicted demand against live DB inventory stock
    from inventory.models import Material
    materials_qs = Material.objects.filter(organization=user.organization)
    def stock_for(cat):
        return float(sum(m.available_quantity for m in materials_qs.filter(category=cat)))

    requirements = [
        {"resource": "Cement", "unit": "bags", "predicted_demand": round(float(mat_pred[0])), "current_stock": stock_for("cement")},
        {"resource": "Steel", "unit": "tons", "predicted_demand": round(float(mat_pred[1]), 1), "current_stock": stock_for("steel")},
        {"resource": "Sand", "unit": "m3", "predicted_demand": round(float(mat_pred[2]), 1), "current_stock": stock_for("sand")},
        {"resource": "Bricks", "unit": "units", "predicted_demand": round(float(mat_pred[3])), "current_stock": stock_for("bricks")},
    ]
    for item in requirements:
        shortage = max(0.0, item["predicted_demand"] - item["current_stock"])
        item["expected_shortage"] = round(shortage, 1)
        item["suggested_purchase_quantity"] = round(shortage * 1.15, 1) if shortage > 0 else 0.0
        item["requirement_period"] = "Next 30 Days"

    has_shortage = any(r["expected_shortage"] > 0 for r in requirements)
    output = {
        "material_requirements": requirements,
        "recommended_workers": workers_needed,
        "predicted_equipment_utilization_percent": round(eq_util, 1),
        "requirement_period": "Next 30 Days",
        "data_source": "synthetic_development",
    }
    factors = [
        {"factor": "Project Footprint & Floors", "impact": "high", "detail": f"{row['area_sqft']:,.0f} sq.ft across {row['floors']} floors drives upcoming consumption."},
        {"factor": "Current Completion Stage", "impact": "medium", "detail": f"At {row['current_progress']:.0f}% completion, active trade intensity sets crew and fleet demand."},
    ]
    recs = [
        f"Maintain ~{workers_needed} active workers on site to sustain schedule pace.",
        f"Target equipment utilization optimization above 75% (forecast: {eq_util:.1f}%).",
    ]
    if has_shortage:
        recs.insert(0, "Issue purchase orders for flagged material shortages with a 15% safety buffer.")

    summary = f"Forecast: {workers_needed} workers, {eq_util:.1f}% fleet utilization, {'shortages detected' if has_shortage else 'stock sufficient'}."
    return Prediction.objects.create(
        organization=user.organization,
        project=project,
        model_version=_active_version("material_demand"),
        requested_by=user,
        model_type="material_demand",
        input_features=row,
        output_data=output,
        predicted_value=float(workers_needed),
        confidence_score=0.82,
        risk_level="high" if has_shortage else "low",
        contributing_factors=factors,
        recommendations=recs,
        summary=summary,
    )
