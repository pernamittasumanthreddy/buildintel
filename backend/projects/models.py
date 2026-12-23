from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from core.models import OrgScopedModel, TimeStampedModel


class ProjectType(models.TextChoices):
    COMMERCIAL = "commercial", "Commercial"
    RESIDENTIAL = "residential", "Residential"
    INDUSTRIAL = "industrial", "Industrial"
    INFRASTRUCTURE = "infrastructure", "Infrastructure"
    MIXED_USE = "mixed_use", "Mixed Use"
    HEALTHCARE = "healthcare", "Healthcare"
    EDUCATIONAL = "educational", "Educational"


class ProjectStatus(models.TextChoices):
    PLANNING = "planning", "Planning"
    ACTIVE = "active", "In Progress"
    ON_HOLD = "on_hold", "On Hold"
    DELAYED = "delayed", "Delayed"
    COMPLETED = "completed", "Completed"
    ARCHIVED = "archived", "Archived"


class Project(OrgScopedModel):
    code = models.CharField(max_length=40, db_index=True)
    name = models.CharField(max_length=220)
    location = models.CharField(max_length=255)
    city = models.CharField(max_length=120, blank=True)
    description = models.TextField(blank=True)
    project_type = models.CharField(max_length=32, choices=ProjectType.choices, default=ProjectType.COMMERCIAL)
    status = models.CharField(max_length=24, choices=ProjectStatus.choices, default=ProjectStatus.PLANNING, db_index=True)
    client_name = models.CharField(max_length=200, blank=True)
    area_sqft = models.DecimalField(max_digits=14, decimal_places=2, default=10000)
    floors = models.PositiveIntegerField(default=1)
    estimated_duration_days = models.PositiveIntegerField(default=180)
    start_date = models.DateField()
    expected_completion_date = models.DateField()
    actual_completion_date = models.DateField(null=True, blank=True)
    estimated_budget = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    completion_percent = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    planned_progress_percent = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0), MaxValueValidator(100)],
    )
    weather_delay_days = models.PositiveIntegerField(default=0)
    manager = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="managed_projects",
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="created_projects",
    )

    class Meta:
        ordering = ["-created_at"]
        unique_together = [("organization", "code")]
        indexes = [
            models.Index(fields=["organization", "status"]),
            models.Index(fields=["start_date", "expected_completion_date"]),
        ]

    @property
    def is_delayed(self):
        return self.status == ProjectStatus.DELAYED or (
            self.completion_percent < self.planned_progress_percent - 10
        )

    def __str__(self):
        return f"{self.code} — {self.name}"


class ProjectMember(TimeStampedModel):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="members")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="project_memberships")
    role_on_project = models.CharField(max_length=80, default="Member")
    assigned_date = models.DateField(auto_now_add=True)

    class Meta:
        unique_together = [("project", "user")]


class ProjectMilestone(TimeStampedModel):
    class MilestoneStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        IN_PROGRESS = "in_progress", "In Progress"
        COMPLETED = "completed", "Completed"
        DELAYED = "delayed", "Delayed"

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="milestones")
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    due_date = models.DateField()
    completed_date = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=24, choices=MilestoneStatus.choices, default=MilestoneStatus.PENDING)
    weight_percent = models.DecimalField(max_digits=5, decimal_places=2, default=10)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "due_date"]


class ProjectTask(TimeStampedModel):
    class TaskStatus(models.TextChoices):
        TODO = "todo", "To Do"
        IN_PROGRESS = "in_progress", "In Progress"
        REVIEW = "review", "In Review"
        DONE = "done", "Done"
        BLOCKED = "blocked", "Blocked"

    class Priority(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"
        CRITICAL = "critical", "Critical"

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="tasks")
    milestone = models.ForeignKey(ProjectMilestone, on_delete=models.SET_NULL, null=True, blank=True, related_name="tasks")
    title = models.CharField(max_length=220)
    description = models.TextField(blank=True)
    assigned_to = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="assigned_tasks")
    status = models.CharField(max_length=24, choices=TaskStatus.choices, default=TaskStatus.TODO, db_index=True)
    priority = models.CharField(max_length=20, choices=Priority.choices, default=Priority.MEDIUM)
    due_date = models.DateField(null=True, blank=True)
    completion_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)

    class Meta:
        ordering = ["-created_at"]


class ProgressUpdate(TimeStampedModel):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="progress_updates")
    reported_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    date = models.DateField()
    summary = models.TextField()
    work_completed = models.TextField(blank=True)
    progress_percent = models.DecimalField(
        max_digits=5, decimal_places=2, validators=[MinValueValidator(0), MaxValueValidator(100)]
    )
    planned_percent = models.DecimalField(
        max_digits=5, decimal_places=2, default=0, validators=[MinValueValidator(0), MaxValueValidator(100)]
    )
    workers_on_site = models.PositiveIntegerField(default=0)
    weather_condition = models.CharField(max_length=80, blank=True)
    weather_delay_hours = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    photo = models.ImageField(upload_to="progress_photos/", null=True, blank=True)

    class Meta:
        ordering = ["-date", "-created_at"]


class SiteIssue(TimeStampedModel):
    class Severity(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"
        CRITICAL = "critical", "Critical"

    class IssueStatus(models.TextChoices):
        OPEN = "open", "Open"
        INVESTIGATING = "investigating", "Investigating"
        RESOLVED = "resolved", "Resolved"
        CLOSED = "closed", "Closed"

    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="site_issues")
    reported_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    title = models.CharField(max_length=220)
    description = models.TextField()
    category = models.CharField(max_length=80, default="Safety")
    severity = models.CharField(max_length=20, choices=Severity.choices, default=Severity.MEDIUM)
    status = models.CharField(max_length=20, choices=IssueStatus.choices, default=IssueStatus.OPEN)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]


class ProjectHistory(TimeStampedModel):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="history")
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    event_type = models.CharField(max_length=80)
    description = models.TextField()

    class Meta:
        ordering = ["-created_at"]
