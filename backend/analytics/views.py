from collections import defaultdict
from django.db.models import Avg, F, Sum
from django.db.models.functions import TruncMonth
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import User
from budgets.models import Budget, Expense
from contractors.models import Contractor, ContractorAgreement
from core.permissions import RoleConstants, get_org_queryset
from equipment.models import Equipment, MaintenanceRecord
from inventory.models import InventoryTransaction, Material
from labour.models import Attendance, Labourer, WageRecord
from ml_engine.models import Prediction
from notifications.models import Notification
from organizations.models import Organization
from projects.models import Project, ProjectMilestone, ProjectTask, SiteIssue
from scheduling.models import ScheduleActivity

from .exporters import export_csv, export_excel, export_pdf


class DashboardView(APIView):
    """Unified role-aware dashboard endpoint backed strictly by database records."""

    def get(self, request):
        user = request.user
        role = user.role
        projects = get_org_queryset(Project.objects.all(), user)
        if role == RoleConstants.CONTRACTOR:
            projects = projects.filter(members__user=user).distinct()

        total_budget = float(projects.aggregate(t=Sum("estimated_budget"))["t"] or 0)
        expenses_qs = get_org_queryset(Expense.objects.all(), user, org_field="project__organization")
        if role == RoleConstants.CONTRACTOR:
            expenses_qs = expenses_qs.filter(project__in=projects)
        actual_expenditure = float(expenses_qs.aggregate(t=Sum("amount"))["t"] or 0)

        materials_qs = get_org_queryset(Material.objects.all(), user)
        low_stock = materials_qs.filter(available_quantity__lte=F("minimum_stock_level"))
        workers_qs = get_org_queryset(Labourer.objects.all(), user)
        equipment_qs = get_org_queryset(Equipment.objects.all(), user)
        milestones_qs = get_org_queryset(
            ProjectMilestone.objects.select_related("project").exclude(status="completed").order_by("due_date"),
            user,
            org_field="project__organization",
        )[:6]
        predictions_qs = get_org_queryset(
            Prediction.objects.select_related("project"),
            user,
            org_field="organization",
        )
        predicted_overruns = predictions_qs.filter(
            model_type="cost_overrun", risk_level__in=["high", "critical"]
        ).count()

        # Charts from real DB
        progress_chart = [
            {
                "name": p.code,
                "fullName": p.name,
                "actual": float(p.completion_percent),
                "planned": float(p.planned_progress_percent),
                "status": p.status,
            }
            for p in projects.order_by("code")[:8]
        ]

        budget_vs_actual = []
        for p in projects.order_by("code")[:8]:
            spent = float(expenses_qs.filter(project=p).aggregate(t=Sum("amount"))["t"] or 0)
            budget_vs_actual.append({
                "name": p.code,
                "fullName": p.name,
                "budget": float(p.estimated_budget),
                "actual": spent,
            })

        monthly_raw = (
            expenses_qs.annotate(month=TruncMonth("expense_date"))
            .values("month")
            .annotate(total=Sum("amount"))
            .order_by("month")
        )
        monthly_expenses = [
            {"month": item["month"].strftime("%b %Y") if item["month"] else "N/A", "amount": float(item["total"] or 0)}
            for item in monthly_raw
        ]

        cat_raw = expenses_qs.values("category").annotate(total=Sum("amount")).order_by("-total")
        category_breakdown = [
            {"category": item["category"].replace("_", " ").title(), "amount": float(item["total"] or 0)}
            for item in cat_raw
        ]

        # Material consumption trend
        tx_qs = get_org_queryset(
            InventoryTransaction.objects.filter(transaction_type="consumption"),
            user,
            org_field="material__organization",
        )
        mat_trend_raw = (
            tx_qs.annotate(month=TruncMonth("transaction_date"))
            .values("month")
            .annotate(quantity=Sum("quantity"), cost=Sum("total_cost"))
            .order_by("month")
        )
        material_trends = [
            {
                "month": item["month"].strftime("%b %Y") if item["month"] else "N/A",
                "quantity": float(item["quantity"] or 0),
                "cost": float(item["cost"] or 0),
            }
            for item in mat_trend_raw
        ]

        # Delay analysis
        delay_analysis = [
            {
                "name": p.code,
                "fullName": p.name,
                "gap": round(float(p.planned_progress_percent - p.completion_percent), 1),
                "weatherDays": p.weather_delay_days,
            }
            for p in projects.order_by("code")[:8]
        ]

        # Resource utilization
        equipment_utilization = [
            {
                "name": eq.asset_code,
                "fullName": eq.name,
                "utilization": float(eq.utilization_percent),
                "status": eq.status,
            }
            for eq in equipment_qs.order_by("-utilization_percent")[:8]
        ]

        recent_notifs = get_org_queryset(Notification.objects.all(), user).order_by("-created_at")[:6]
        recent_activities = [
            {
                "id": n.id,
                "title": n.title,
                "message": n.message,
                "severity": n.severity,
                "type": n.notification_type,
                "created_at": n.created_at,
            }
            for n in recent_notifs
        ]

        open_issues = get_org_queryset(
            SiteIssue.objects.exclude(status__in=["resolved", "closed"]),
            user,
            org_field="project__organization",
        ).count()
        pending_tasks = get_org_queryset(
            ProjectTask.objects.exclude(status="done"),
            user,
            org_field="project__organization",
        )
        if role == RoleConstants.CONTRACTOR:
            pending_tasks = pending_tasks.filter(assigned_to=user)

        return Response(
            {
                "role": role,
                "kpis": {
                    "total_projects": projects.count(),
                    "active_projects": projects.filter(status="active").count(),
                    "completed_projects": projects.filter(status="completed").count(),
                    "delayed_projects": projects.filter(status="delayed").count(),
                    "total_budget": round(total_budget, 2),
                    "actual_expenditure": round(actual_expenditure, 2),
                    "budget_utilization_percent": round((actual_expenditure / total_budget * 100), 1) if total_budget > 0 else 0,
                    "predicted_overruns": predicted_overruns,
                    "low_stock_alerts": low_stock.count(),
                    "total_materials": materials_qs.count(),
                    "total_workers": workers_qs.count(),
                    "available_workers": workers_qs.filter(availability="available").count(),
                    "total_equipment": equipment_qs.count(),
                    "avg_equipment_utilization": round(float(equipment_qs.aggregate(a=Avg("utilization_percent"))["a"] or 0), 1),
                    "open_issues": open_issues,
                    "pending_tasks": pending_tasks.count(),
                    "organizations_count": Organization.objects.count() if role == RoleConstants.SUPER_ADMIN else 1,
                    "users_count": User.objects.count() if role == RoleConstants.SUPER_ADMIN else User.objects.filter(organization=user.organization).count(),
                },
                "charts": {
                    "progress": progress_chart,
                    "budget_vs_actual": budget_vs_actual,
                    "monthly_expenses": monthly_expenses,
                    "category_breakdown": category_breakdown,
                    "material_trends": material_trends,
                    "delay_analysis": delay_analysis,
                    "equipment_utilization": equipment_utilization,
                },
                "low_stock_items": [
                    {
                        "id": m.id,
                        "name": m.name,
                        "available": float(m.available_quantity),
                        "minimum": float(m.minimum_stock_level),
                        "unit": m.unit,
                    }
                    for m in low_stock[:5]
                ],
                "upcoming_milestones": [
                    {
                        "id": ms.id,
                        "title": ms.title,
                        "project_name": ms.project.name,
                        "due_date": ms.due_date,
                        "status": ms.status,
                    }
                    for ms in milestones_qs
                ],
                "recent_activities": recent_activities,
            }
        )


class FinancialAnalyticsView(APIView):
    def get(self, request):
        user = request.user
        expenses = get_org_queryset(Expense.objects.select_related("project"), user, org_field="project__organization")
        projects = get_org_queryset(Project.objects.all(), user)

        project_id = request.query_params.get("project")
        category = request.query_params.get("category")
        date_from = request.query_params.get("date_from")
        date_to = request.query_params.get("date_to")

        if project_id:
            expenses = expenses.filter(project_id=project_id)
            projects = projects.filter(id=project_id)
        if category:
            expenses = expenses.filter(category=category)
        if date_from:
            expenses = expenses.filter(expense_date__gte=date_from)
        if date_to:
            expenses = expenses.filter(expense_date__lte=date_to)

        total_budget = float(projects.aggregate(t=Sum("estimated_budget"))["t"] or 0)
        total_actual = float(expenses.aggregate(t=Sum("amount"))["t"] or 0)
        variance = round(total_actual - total_budget, 2)

        by_category = list(
            expenses.values("category").annotate(total=Sum("amount")).order_by("-total")
        )
        by_category_fmt = [
            {"category": c["category"], "label": c["category"].replace("_", " ").title(), "amount": float(c["total"] or 0)}
            for c in by_category
        ]

        by_project_fmt = []
        for p in projects:
            spent = float(expenses.filter(project=p).aggregate(t=Sum("amount"))["t"] or 0)
            est = float(p.estimated_budget or 0)
            by_project_fmt.append({
                "id": p.id,
                "code": p.code,
                "name": p.name,
                "budget": est,
                "actual": spent,
                "variance": round(spent - est, 2),
                "utilization": round((spent / est * 100), 1) if est > 0 else 0,
            })

        monthly = (
            expenses.annotate(month=TruncMonth("expense_date"))
            .values("month", "category")
            .annotate(total=Sum("amount"))
            .order_by("month")
        )
        monthly_map = defaultdict(lambda: {"material": 0.0, "labour": 0.0, "equipment": 0.0, "contractor": 0.0, "other": 0.0, "total": 0.0})
        for row in monthly:
            key = row["month"].strftime("%b %Y") if row["month"] else "Unknown"
            val = float(row["total"] or 0)
            cat = row["category"] if row["category"] in ("material", "labour", "equipment", "contractor") else "other"
            monthly_map[key][cat] += val
            monthly_map[key]["total"] += val
        monthly_series = [{"month": k, **v} for k, v in monthly_map.items()]

        return Response(
            {
                "summary": {
                    "total_budget": round(total_budget, 2),
                    "total_expenditure": round(total_actual, 2),
                    "remaining_budget": round(total_budget - total_actual, 2),
                    "utilization_percent": round((total_actual / total_budget * 100), 1) if total_budget > 0 else 0,
                    "cost_variance": variance,
                    "expense_count": expenses.count(),
                },
                "by_category": by_category_fmt,
                "by_project": by_project_fmt,
                "monthly_series": monthly_series,
            }
        )


class ReportExportView(APIView):
    """Exports any of the 8 construction intelligence reports as PDF, Excel, or CSV."""

    def get(self, request, report_type):
        fmt = request.query_params.get("export_format", "csv").lower()
        user = request.user
        project_id = request.query_params.get("project")

        title, headers, rows = self._build_report(report_type, user, project_id)
        if not headers:
            return Response({"message": f"Unknown report type: {report_type}"}, status=400)

        if fmt == "pdf":
            return export_pdf(title, headers, rows)
        if fmt in ("xlsx", "excel"):
            return export_excel(title, headers, rows)
        return export_csv(title, headers, rows)

    def _build_report(self, report_type, user, project_id):
        projects = get_org_queryset(Project.objects.all(), user)
        if project_id:
            projects = projects.filter(id=project_id)

        if report_type == "project-progress":
            return (
                "Project Progress Report",
                ["Code", "Project Name", "Type", "Status", "Planned %", "Actual %", "Start", "Target End", "Weather Delay (d)"],
                [
                    [p.code, p.name, p.get_project_type_display(), p.get_status_display(), float(p.planned_progress_percent), float(p.completion_percent), p.start_date, p.expected_completion_date, p.weather_delay_days]
                    for p in projects
                ],
            )
        if report_type == "budget":
            budgets = Budget.objects.filter(project__in=projects).select_related("project")
            return (
                "Budget Utilization Report",
                ["Project", "Initial Budget", "Expenditure", "Remaining", "Utilization %", "Projected Final", "Variance"],
                [
                    [b.project.name, b.initial_budget, b.current_expenditure, b.remaining_budget, b.utilization_percent, b.estimated_final_cost, b.cost_variance]
                    for b in budgets
                ],
            )
        if report_type == "cost-overrun":
            preds = get_org_queryset(Prediction.objects.filter(model_type="cost_overrun").select_related("project"), user)
            return (
                "AI Cost Overrun Prediction Report",
                ["Project", "Risk Level", "Risk Score", "Predicted Value", "Deviation", "Generated At"],
                [
                    [p.project.name if p.project else "Portfolio", p.risk_level, round(float(p.confidence_score), 3), round(float(p.predicted_value or 0), 2), p.summary[:80], p.created_at.strftime("%Y-%m-%d")]
                    for p in preds[:100]
                ],
            )
        if report_type == "material-consumption":
            txs = get_org_queryset(
                InventoryTransaction.objects.select_related("material", "project", "supplier"),
                user,
                org_field="material__organization",
            )
            if project_id:
                txs = txs.filter(project_id=project_id)
            return (
                "Material Consumption Report",
                ["Date", "Material", "Type", "Quantity", "Unit Price", "Total Cost", "Project", "Supplier"],
                [
                    [t.transaction_date, t.material.name, t.transaction_type, float(t.quantity), float(t.unit_price), float(t.total_cost), t.project.name if t.project else "-", t.supplier.name if t.supplier else "-"]
                    for t in txs[:200]
                ],
            )
        if report_type == "labour-attendance":
            records = get_org_queryset(
                Attendance.objects.select_related("labourer", "project"),
                user,
                org_field="labourer__organization",
            )
            if project_id:
                records = records.filter(project_id=project_id)
            return (
                "Labour Attendance Report",
                ["Date", "Worker", "Category", "Project", "Status", "Hours", "Overtime"],
                [
                    [r.date, r.labourer.full_name, r.labourer.category, r.project.name, r.status, float(r.hours_worked), float(r.overtime_hours)]
                    for r in records[:200]
                ],
            )
        if report_type == "equipment-utilization":
            eqs = get_org_queryset(Equipment.objects.all(), user)
            return (
                "Equipment Utilization Report",
                ["Asset Code", "Equipment", "Category", "Status", "Utilization %", "Hours Logged", "Downtime (h)", "Daily Rate"],
                [
                    [e.asset_code, e.name, e.category, e.get_status_display(), float(e.utilization_percent), float(e.total_hours_logged), float(e.downtime_hours), float(e.daily_rental_rate)]
                    for e in eqs
                ],
            )
        if report_type == "contractor-performance":
            agreements = get_org_queryset(
                ContractorAgreement.objects.select_related("contractor", "project"),
                user,
                org_field="contractor__organization",
            )
            return (
                "Contractor Performance Report",
                ["Contractor", "Specialty", "Project", "Contract #", "Est. Value", "Total Paid", "Completion %", "Rating"],
                [
                    [a.contractor.company_name, a.contractor.specialty, a.project.name, a.contract_number, float(a.estimated_value), a.total_paid, float(a.work_completion_percent), float(a.contractor.performance_rating)]
                    for a in agreements
                ],
            )
        if report_type == "project-completion":
            return (
                "Project Completion Summary",
                ["Code", "Project", "Client", "Location", "Status", "Budget", "Completion %", "Target Date"],
                [
                    [p.code, p.name, p.client_name, p.location, p.get_status_display(), float(p.estimated_budget), float(p.completion_percent), p.expected_completion_date]
                    for p in projects
                ],
            )
        return ("", [], [])
