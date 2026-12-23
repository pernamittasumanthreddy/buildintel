from django.conf import settings
from django.db import models
from core.models import TimeStampedModel


class Notification(TimeStampedModel):
    class Type(models.TextChoices):
        LOW_STOCK = "low_stock", "Low Material Stock"
        BUDGET_OVERRUN = "budget_overrun", "Budget Overrun"
        PROJECT_DELAY = "project_delay", "Project Delay"
        MILESTONE_UPCOMING = "milestone_upcoming", "Upcoming Milestone"
        EQUIPMENT_MAINTENANCE = "equipment_maintenance", "Equipment Maintenance"
        CONTRACTOR_DEADLINE = "contractor_deadline", "Contractor Deadline"
        APPROVAL_PENDING = "approval_pending", "Pending Approval"
        ASSIGNMENT = "assignment", "Project Assignment"
        GENERAL = "general", "General"

    class Severity(models.TextChoices):
        INFO = "info", "Info"
        WARNING = "warning", "Warning"
        CRITICAL = "critical", "Critical"
        SUCCESS = "success", "Success"

    organization = models.ForeignKey("organizations.Organization", on_delete=models.CASCADE, related_name="notifications")
    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True, related_name="notifications")
    project = models.ForeignKey("projects.Project", on_delete=models.SET_NULL, null=True, blank=True, related_name="notifications")
    notification_type = models.CharField(max_length=32, choices=Type.choices, default=Type.GENERAL, db_index=True)
    severity = models.CharField(max_length=16, choices=Severity.choices, default=Severity.INFO)
    title = models.CharField(max_length=220)
    message = models.TextField()
    link = models.CharField(max_length=255, blank=True)
    is_read = models.BooleanField(default=False, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["organization", "is_read", "created_at"])]
