from django.db.models import Sum
from rest_framework import serializers
from .models import Budget, Expense, FinancialTransaction


class BudgetSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    project_code = serializers.CharField(source="project.code", read_only=True)
    completion_percent = serializers.DecimalField(source="project.completion_percent", max_digits=5, decimal_places=2, read_only=True)
    initial_budget = serializers.ReadOnlyField()
    current_expenditure = serializers.ReadOnlyField()
    remaining_budget = serializers.ReadOnlyField()
    utilization_percent = serializers.ReadOnlyField()
    estimated_final_cost = serializers.ReadOnlyField()
    cost_variance = serializers.ReadOnlyField()
    category_comparison = serializers.SerializerMethodField()

    class Meta:
        model = Budget
        fields = [
            "id", "project", "project_name", "project_code", "completion_percent",
            "material_estimated", "labour_estimated", "equipment_estimated",
            "transport_estimated", "contractor_estimated", "misc_estimated",
            "contingency_estimated", "notes", "initial_budget", "current_expenditure",
            "remaining_budget", "utilization_percent", "estimated_final_cost",
            "cost_variance", "category_comparison", "updated_at",
        ]

    def validate(self, attrs):
        for field in (
            "material_estimated", "labour_estimated", "equipment_estimated",
            "transport_estimated", "contractor_estimated", "misc_estimated", "contingency_estimated",
        ):
            val = attrs.get(field)
            if val is not None and float(val) < 0:
                raise serializers.ValidationError({field: "Estimated amount cannot be negative."})
        return attrs

    def get_category_comparison(self, obj):
        actuals = dict(
            obj.project.expenses.values("category").annotate(total=Sum("amount")).values_list("category", "total")
        )
        cats = [
            ("material", "Material", obj.material_estimated),
            ("labour", "Labour", obj.labour_estimated),
            ("equipment", "Equipment", obj.equipment_estimated),
            ("transport", "Transport", obj.transport_estimated),
            ("contractor", "Contractor", obj.contractor_estimated),
            ("misc", "Miscellaneous", obj.misc_estimated),
            ("contingency", "Contingency", obj.contingency_estimated),
        ]
        return [
            {"category": key, "label": label, "estimated": float(est), "actual": float(actuals.get(key, 0) or 0)}
            for key, label, est in cats
        ]


class ExpenseSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    category_display = serializers.CharField(source="get_category_display", read_only=True)
    recorded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Expense
        fields = [
            "id", "project", "project_name", "category", "category_display",
            "title", "description", "amount", "expense_date", "vendor",
            "invoice_number", "is_approved", "recorded_by", "recorded_by_name", "created_at",
        ]
        read_only_fields = ["recorded_by", "created_at"]

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Expense amount must be greater than zero.")
        return value

    def get_recorded_by_name(self, obj):
        return obj.recorded_by.full_name if obj.recorded_by else "System"


class FinancialTransactionSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)

    class Meta:
        model = FinancialTransaction
        fields = [
            "id", "project", "project_name", "expense", "direction", "category",
            "amount", "transaction_date", "reference", "notes", "created_at",
        ]

    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Transaction amount must be greater than zero.")
        return value
