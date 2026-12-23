from django.db.models import Sum
from rest_framework import serializers
from .models import Contractor, ContractorAgreement, ContractorPayment


class ContractorPaymentSerializer(serializers.ModelSerializer):
    contractor_name = serializers.CharField(source="agreement.contractor.company_name", read_only=True)
    project_name = serializers.CharField(source="agreement.project.name", read_only=True)

    class Meta:
        model = ContractorPayment
        fields = ["id", "agreement", "contractor_name", "project_name", "amount", "payment_date", "reference", "milestone_note", "created_at"]


class ContractorAgreementSerializer(serializers.ModelSerializer):
    contractor_name = serializers.CharField(source="contractor.company_name", read_only=True)
    project_name = serializers.CharField(source="project.name", read_only=True)
    total_paid = serializers.ReadOnlyField()
    variance = serializers.ReadOnlyField()

    class Meta:
        model = ContractorAgreement
        fields = [
            "id", "contractor", "contractor_name", "project", "project_name",
            "contract_number", "scope_of_work", "estimated_value", "start_date",
            "end_date", "work_completion_percent", "status", "total_paid", "variance", "created_at",
        ]


class ContractorSerializer(serializers.ModelSerializer):
    active_contracts = serializers.SerializerMethodField()
    total_contract_value = serializers.SerializerMethodField()
    total_paid = serializers.SerializerMethodField()

    class Meta:
        model = Contractor
        fields = [
            "id", "company_name", "contact_person", "specialty", "email", "phone",
            "license_number", "address", "performance_rating", "on_time_delivery_rate",
            "is_active", "active_contracts", "total_contract_value", "total_paid", "created_at",
        ]

    def get_active_contracts(self, obj):
        return obj.agreements.filter(status="active").count()

    def get_total_contract_value(self, obj):
        return float(obj.agreements.aggregate(t=Sum("estimated_value"))["t"] or 0)

    def get_total_paid(self, obj):
        return float(ContractorPayment.objects.filter(agreement__contractor=obj).aggregate(t=Sum("amount"))["t"] or 0)
