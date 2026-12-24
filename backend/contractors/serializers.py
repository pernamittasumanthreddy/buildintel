from django.db.models import Sum
from rest_framework import serializers
from .models import Contractor, ContractorAgreement, ContractorPayment


class ContractorPaymentSerializer(serializers.ModelSerializer):
    contractor_name = serializers.CharField(source="agreement.contractor.company_name", read_only=True)
    project_name = serializers.CharField(source="agreement.project.name", read_only=True)

    class Meta:
        model = ContractorPayment
        fields = ["id", "agreement", "contractor_name", "project_name", "amount", "payment_date", "reference", "milestone_note", "created_at"]


    def validate_amount(self, value):
        if value <= 0:
            raise serializers.ValidationError("Payment amount must be greater than zero.")
        return value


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


    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError({"end_date": "Agreement end date must be on or after start date."})
        val = attrs.get("estimated_value", getattr(self.instance, "estimated_value", 1))
        if val is not None and float(val) <= 0:
            raise serializers.ValidationError({"estimated_value": "Estimated value must be greater than zero."})
        comp = attrs.get("work_completion_percent")
        if comp is not None and (float(comp) < 0 or float(comp) > 100):
            raise serializers.ValidationError({"work_completion_percent": "Completion percent must be between 0 and 100."})
        return attrs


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

    def validate_performance_rating(self, value):
        if value < 0 or value > 5:
            raise serializers.ValidationError("Performance rating must be between 0 and 5.")
        return value

    def validate_on_time_delivery_rate(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError("On-time delivery rate must be between 0 and 100.")
        return value

    def get_active_contracts(self, obj):
        return obj.agreements.filter(status="active").count()

    def get_total_contract_value(self, obj):
        return float(obj.agreements.aggregate(t=Sum("estimated_value"))["t"] or 0)

    def get_total_paid(self, obj):
        return float(ContractorPayment.objects.filter(agreement__contractor=obj).aggregate(t=Sum("amount"))["t"] or 0)
