from django.contrib import admin
from .models import Contractor, ContractorAgreement, ContractorPayment


@admin.register(Contractor)
class ContractorAdmin(admin.ModelAdmin):
    list_display = ("company_name", "contact_person", "specialty", "performance_rating", "on_time_delivery_rate", "is_active")
    list_filter = ("is_active", "specialty", "organization")
    search_fields = ("company_name", "contact_person", "license_number")


@admin.register(ContractorAgreement)
class ContractorAgreementAdmin(admin.ModelAdmin):
    list_display = ("contract_number", "contractor", "project", "estimated_value", "work_completion_percent", "status")
    list_filter = ("status",)
    search_fields = ("contract_number", "contractor__company_name", "project__name")


@admin.register(ContractorPayment)
class ContractorPaymentAdmin(admin.ModelAdmin):
    list_display = ("agreement", "amount", "payment_date", "reference")
    search_fields = ("reference", "milestone_note")
