from django.conf import settings
from django.db import models
from django.db.models import Sum
from core.models import TimeStampedModel


class ExpenseCategory(models.TextChoices):
    MATERIAL = "material", "Material"
    LABOUR = "labour", "Labour"
    EQUIPMENT = "equipment", "Equipment Rental"
    TRANSPORT = "transport", "Transportation"
    CONTRACTOR = "contractor", "Contractor"
    MISC = "misc", "Miscellaneous"
    CONTINGENCY = "contingency", "Contingency"


class Budget(TimeStampedModel):
    project = models.OneToOneField("projects.Project", on_delete=models.CASCADE, related_name="budget")
    material_estimated = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    labour_estimated = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    equipment_estimated = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    transport_estimated = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    contractor_estimated = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    misc_estimated = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    contingency_estimated = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    notes = models.TextField(blank=True)

    @property
    def initial_budget(self):
        return float(
            self.material_estimated
            + self.labour_estimated
            + self.equipment_estimated
            + self.transport_estimated
            + self.contractor_estimated
            + self.misc_estimated
            + self.contingency_estimated
        )

    @property
    def current_expenditure(self):
        return float(self.project.expenses.aggregate(t=Sum("amount"))["t"] or 0)

    @property
    def remaining_budget(self):
        return round(self.initial_budget - self.current_expenditure, 2)

    @property
    def utilization_percent(self):
        if self.initial_budget <= 0:
            return 0.0
        return round((self.current_expenditure / self.initial_budget) * 100, 1)

    @property
    def estimated_final_cost(self):
        progress = float(self.project.completion_percent or 0)
        spent = self.current_expenditure
        if progress >= 5:
            projected = (spent / progress) * 100
            return round(max(projected, spent), 2)
        return round(self.initial_budget, 2)

    @property
    def cost_variance(self):
        return round(self.estimated_final_cost - self.initial_budget, 2)

    def __str__(self):
        return f"Budget — {self.project.name}"

    class Meta:
        ordering = ["-updated_at", "-id"]


class Expense(TimeStampedModel):
    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, related_name="expenses")
    category = models.CharField(max_length=24, choices=ExpenseCategory.choices, db_index=True)
    title = models.CharField(max_length=220)
    description = models.TextField(blank=True)
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    expense_date = models.DateField(db_index=True)
    vendor = models.CharField(max_length=180, blank=True)
    invoice_number = models.CharField(max_length=80, blank=True)
    is_approved = models.BooleanField(default=True)
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ["-expense_date", "-created_at"]
        indexes = [models.Index(fields=["project", "category", "expense_date"])]


class FinancialTransaction(TimeStampedModel):
    class Direction(models.TextChoices):
        INFLOW = "inflow", "Inflow / Funding"
        OUTFLOW = "outflow", "Outflow / Payment"

    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, related_name="financial_transactions")
    expense = models.ForeignKey(Expense, on_delete=models.SET_NULL, null=True, blank=True, related_name="ledger_entries")
    direction = models.CharField(max_length=16, choices=Direction.choices, default=Direction.OUTFLOW)
    category = models.CharField(max_length=40, default="misc")
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    transaction_date = models.DateField()
    reference = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-transaction_date", "-created_at"]
