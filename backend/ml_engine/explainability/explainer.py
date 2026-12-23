"""Human-readable feature attribution and actionable construction recommendations."""


def explain_cost_overrun(features: dict, overrun_pct: float, risk_prob: float) -> tuple[list[dict], list[str]]:
    factors = []
    recs = []
    burn_gap = features.get("spend_ratio", 0) - (features.get("progress_percent", 0) / 100.0)
    if burn_gap > 0.06:
        factors.append({
            "factor": "Expenditure Burn Gap",
            "impact": "high",
            "detail": f"Spending is {round(burn_gap * 100, 1)}% ahead of physical completion.",
        })
        recs.append("Audit active work packages and freeze non-critical change orders until earned value aligns.")

    mat_idx = features.get("material_price_index", 1.0)
    if mat_idx > 1.08:
        factors.append({
            "factor": "Material Price Escalation",
            "impact": "high" if mat_idx > 1.18 else "medium",
            "detail": f"Material price index at {mat_idx:.2f}x baseline elevates structural package costs.",
        })
        recs.append("Lock bulk fixed-rate supplier agreements for cement, steel, and aggregates for the next 90 days.")

    scope = features.get("scope_changes", 0)
    if scope >= 2:
        factors.append({
            "factor": "Scope Revisions",
            "impact": "medium" if scope < 4 else "high",
            "detail": f"{scope} recorded scope modifications add rework and contingency exposure.",
        })
        recs.append("Enforce formal cost-impact sign-off prior to approving additional scope revisions.")

    util = features.get("resource_utilization", 0.8)
    if util < 0.72:
        factors.append({
            "factor": "Low Resource Utilization",
            "impact": "medium",
            "detail": f"Resource utilization at {round(util * 100)}% raises idle overhead costs.",
        })
        recs.append("Rebalance underutilized equipment and crew assignments across active project phases.")

    if not factors:
        factors.append({
            "factor": "Balanced Cost Indicators",
            "impact": "low",
            "detail": "Expenditure pace, material index, and utilization are within healthy tolerances.",
        })
        recs.append("Maintain weekly earned-value tracking and preserve contingency reserves.")

    if overrun_pct > 15 or risk_prob > 0.75:
        recs.append("Convene executive cost-control review and activate contingency release protocol.")

    return factors, recs


def explain_delay(features: dict, delay_days: float) -> tuple[list[dict], list[str]]:
    factors = []
    recs = []
    gap = features.get("planned_progress", 0) - features.get("current_progress", 0)
    if gap > 5:
        factors.append({
            "factor": "Schedule Slip Gap",
            "impact": "high" if gap > 15 else "medium",
            "detail": f"Actual progress trails planned baseline by {round(gap, 1)} percentage points.",
        })
        recs.append("Fast-track critical-path activities and sequence overlapping finishing trades.")

    labour = features.get("labour_availability", 1.0)
    if labour < 0.82:
        factors.append({
            "factor": "Labour Availability Shortfall",
            "impact": "high" if labour < 0.7 else "medium",
            "detail": f"Workforce availability at {round(labour * 100)}% constrains daily production rates.",
        })
        recs.append("Mobilize temporary skilled crews or approve targeted weekend overtime shifts.")

    shortage = features.get("material_shortage_score", 0)
    if shortage > 0.3:
        factors.append({
            "factor": "Material Shortage Risk",
            "impact": "high" if shortage > 0.6 else "medium",
            "detail": f"Material shortage risk index of {shortage:.2f} threatens task continuity.",
        })
        recs.append("Expedite secondary supplier POs and maintain a 14-day buffer on critical consumables.")

    downtime = features.get("equipment_downtime_hours", 0)
    if downtime > 40:
        factors.append({
            "factor": "Equipment Downtime",
            "impact": "medium",
            "detail": f"{round(downtime, 1)} downtime hours reduce lifting and earthwork throughput.",
        })
        recs.append("Schedule preventive maintenance off-shift and line up standby rental machinery.")

    weather = features.get("weather_delay_days", 0)
    if weather > 3:
        factors.append({
            "factor": "Weather-Related Delays",
            "impact": "medium" if weather < 10 else "high",
            "detail": f"{int(weather)} manually logged weather-impacted days shifted downstream tasks.",
        })
        recs.append("Prioritize weather-protected interior MEP and finishing packages during adverse days.")

    if not factors:
        factors.append({
            "factor": "On-Track Schedule Execution",
            "impact": "low",
            "detail": "Labour, materials, and equipment uptime align well with target milestones.",
        })
        recs.append("Continue bi-weekly look-ahead scheduling and milestone buffer monitoring.")

    return factors, recs
