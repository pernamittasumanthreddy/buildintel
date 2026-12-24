from django.contrib import admin
from .models import AuditLog, Organization, OrganizationSettings


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "city", "country", "currency", "is_active")
    list_filter = ("is_active", "country", "currency")
    search_fields = ("name", "slug", "email")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(OrganizationSettings)
class OrganizationSettingsAdmin(admin.ModelAdmin):
    list_display = ("organization", "low_stock_alert_enabled", "budget_overrun_threshold_percent", "delay_warning_days", "auto_run_ml_predictions")
    list_filter = ("low_stock_alert_enabled", "auto_run_ml_predictions")


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ("action", "entity_type", "entity_id", "user", "organization", "created_at")
    list_filter = ("action", "entity_type", "organization")
    search_fields = ("description", "entity_id", "user__email")
    readonly_fields = ("created_at", "updated_at")
