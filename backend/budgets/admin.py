from django.contrib import admin
from .models import Budget, Expense, FinancialTransaction


@admin.register(Budget)
class BudgetAdmin(admin.ModelAdmin):
    list_display = ("project", "material_estimated", "labour_estimated", "equipment_estimated", "contingency_estimated", "updated_at")
    search_fields = ("project__name", "project__code")


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ("project", "category", "title", "amount", "expense_date", "vendor", "is_approved")
    list_filter = ("category", "is_approved", "expense_date")
    search_fields = ("title", "vendor", "invoice_number")


@admin.register(FinancialTransaction)
class FinancialTransactionAdmin(admin.ModelAdmin):
    list_display = ("project", "direction", "category", "amount", "transaction_date", "reference")
    list_filter = ("direction", "category")
