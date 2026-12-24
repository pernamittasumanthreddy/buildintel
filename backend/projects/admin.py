from django.contrib import admin
from .models import (
    ProgressUpdate,
    Project,
    ProjectHistory,
    ProjectMember,
    ProjectMilestone,
    ProjectTask,
    SiteIssue,
)


@admin.register(Project)
class ProjectAdmin(admin.ModelAdmin):
    list_display = ("code", "name", "project_type", "status", "city", "estimated_budget", "completion_percent", "manager")
    list_filter = ("status", "project_type", "organization")
    search_fields = ("code", "name", "location", "client_name")


@admin.register(ProjectMember)
class ProjectMemberAdmin(admin.ModelAdmin):
    list_display = ("project", "user", "role_on_project", "assigned_date")
    search_fields = ("project__name", "user__email", "role_on_project")


@admin.register(ProjectMilestone)
class ProjectMilestoneAdmin(admin.ModelAdmin):
    list_display = ("project", "title", "due_date", "status", "weight_percent")
    list_filter = ("status",)
    search_fields = ("title", "project__name")


@admin.register(ProjectTask)
class ProjectTaskAdmin(admin.ModelAdmin):
    list_display = ("project", "title", "status", "priority", "assigned_to", "due_date")
    list_filter = ("status", "priority")
    search_fields = ("title", "project__name")


@admin.register(ProgressUpdate)
class ProgressUpdateAdmin(admin.ModelAdmin):
    list_display = ("project", "date", "progress_percent", "workers_on_site", "reported_by")
    list_filter = ("date",)
    search_fields = ("project__name", "summary")


@admin.register(SiteIssue)
class SiteIssueAdmin(admin.ModelAdmin):
    list_display = ("project", "title", "category", "severity", "status")
    list_filter = ("severity", "status", "category")
    search_fields = ("title", "project__name")


@admin.register(ProjectHistory)
class ProjectHistoryAdmin(admin.ModelAdmin):
    list_display = ("project", "event_type", "actor", "created_at")
    list_filter = ("event_type",)
