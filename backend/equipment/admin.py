from django.contrib import admin
from .models import Equipment, EquipmentAssignment, MaintenanceRecord


@admin.register(Equipment)
class EquipmentAdmin(admin.ModelAdmin):
    list_display = ("asset_code", "name", "category", "status", "utilization_percent", "daily_rental_rate")
    list_filter = ("status", "category", "organization")
    search_fields = ("asset_code", "name", "manufacturer")


@admin.register(EquipmentAssignment)
class EquipmentAssignmentAdmin(admin.ModelAdmin):
    list_display = ("equipment", "project", "assigned_from", "assigned_until", "hours_used", "total_operating_cost")
    search_fields = ("equipment__name", "project__name")


@admin.register(MaintenanceRecord)
class MaintenanceRecordAdmin(admin.ModelAdmin):
    list_display = ("equipment", "maintenance_type", "scheduled_date", "cost", "is_completed")
    list_filter = ("maintenance_type", "is_completed")
