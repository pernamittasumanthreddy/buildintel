from django.contrib import admin
from .models import ProjectSchedule, ScheduleActivity


@admin.register(ProjectSchedule)
class ProjectScheduleAdmin(admin.ModelAdmin):
    list_display = ("project", "baseline_start", "baseline_end", "updated_at")
    search_fields = ("project__name", "project__code")


@admin.register(ScheduleActivity)
class ScheduleActivityAdmin(admin.ModelAdmin):
    list_display = ("schedule", "name", "phase", "assigned_team", "planned_start", "planned_end", "progress_percent", "status")
    list_filter = ("status", "phase")
    search_fields = ("name", "assigned_team")
