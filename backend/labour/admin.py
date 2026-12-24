from django.contrib import admin
from .models import Attendance, Labourer, WageRecord


@admin.register(Labourer)
class LabourerAdmin(admin.ModelAdmin):
    list_display = ("employee_code", "full_name", "category", "skill_level", "daily_wage", "availability", "current_project")
    list_filter = ("skill_level", "availability", "category", "organization")
    search_fields = ("employee_code", "full_name", "category")


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = ("labourer", "project", "date", "status", "hours_worked", "overtime_hours")
    list_filter = ("status", "date")
    search_fields = ("labourer__full_name", "project__name")


@admin.register(WageRecord)
class WageRecordAdmin(admin.ModelAdmin):
    list_display = ("labourer", "project", "period_start", "period_end", "net_amount", "payment_status")
    list_filter = ("payment_status",)
    search_fields = ("labourer__full_name", "project__name")
