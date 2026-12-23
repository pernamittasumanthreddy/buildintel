from rest_framework import viewsets
from core.permissions import create_notification, get_org_queryset
from .models import Budget, Expense, FinancialTransaction
from .serializers import BudgetSerializer, ExpenseSerializer, FinancialTransactionSerializer


class BudgetViewSet(viewsets.ModelViewSet):
    serializer_class = BudgetSerializer
    filterset_fields = ["project"]

    def get_queryset(self):
        return get_org_queryset(
            Budget.objects.select_related("project").prefetch_related("project__expenses"),
            self.request.user,
            org_field="project__organization",
        )

    def perform_create(self, serializer):
        budget = serializer.save()
        budget.project.estimated_budget = budget.initial_budget
        budget.project.save(update_fields=["estimated_budget", "updated_at"])

    def perform_update(self, serializer):
        budget = serializer.save()
        budget.project.estimated_budget = budget.initial_budget
        budget.project.save(update_fields=["estimated_budget", "updated_at"])


class ExpenseViewSet(viewsets.ModelViewSet):
    serializer_class = ExpenseSerializer
    filterset_fields = ["project", "category", "is_approved"]
    search_fields = ["title", "vendor", "invoice_number", "description"]
    ordering_fields = ["expense_date", "amount", "created_at"]

    def get_queryset(self):
        return get_org_queryset(
            Expense.objects.select_related("project", "recorded_by"),
            self.request.user,
            org_field="project__organization",
        )

    def perform_create(self, serializer):
        expense = serializer.save(recorded_by=self.request.user)
        FinancialTransaction.objects.create(
            project=expense.project,
            expense=expense,
            direction="outflow",
            category=expense.category,
            amount=expense.amount,
            transaction_date=expense.expense_date,
            reference=expense.invoice_number,
            notes=expense.title,
        )
        budget = getattr(expense.project, "budget", None)
        if budget and budget.utilization_percent >= 90:
            create_notification(
                organization=expense.project.organization,
                title=f"Budget Alert: {expense.project.name}",
                message=f"Budget utilization reached {budget.utilization_percent}% (Remaining: ${budget.remaining_budget:,.2f}).",
                notification_type="budget_overrun",
                severity="critical" if budget.utilization_percent >= 100 else "warning",
                project=expense.project,
                link="/budgets",
            )


class FinancialTransactionViewSet(viewsets.ModelViewSet):
    serializer_class = FinancialTransactionSerializer
    filterset_fields = ["project", "direction", "category"]

    def get_queryset(self):
        return get_org_queryset(
            FinancialTransaction.objects.select_related("project"),
            self.request.user,
            org_field="project__organization",
        )
