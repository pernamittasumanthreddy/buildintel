from django.db import models
from django.utils import timezone
from core.models import TimeStampedModel


class ProjectSchedule(TimeStampedModel):
    project = models.OneToOneField("projects.Project", on_delete=models.CASCADE, related_name="schedule")
    baseline_start = models.DateField()
    baseline_end = models.DateField()
    notes = models.TextField(blank=True)

    def __str__(self):
        return f"Schedule — {self.project.name}"


class ScheduleActivity(TimeStampedModel):
    class Status(models.TextChoices):
        NOT_STARTED = "not_started", "Not Started"
        IN_PROGRESS = "in_progress", "In Progress"
        COMPLETED = "completed", "Completed"
        DELAYED = "delayed", "Delayed"

    schedule = models.ForeignKey(ProjectSchedule, on_delete=models.CASCADE, related_name="activities")
    name = models.CharField(max_length=220)
    phase = models.CharField(max_length=100, default="Construction")
    assigned_team = models.CharField(max_length=150, blank=True)
    planned_start = models.DateField()
    planned_end = models.DateField()
    actual_start = models.DateField(null=True, blank=True)
    actual_end = models.DateField(null=True, blank=True)
    progress_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.NOT_STARTED)
    depends_on = models.ForeignKey("self", on_delete=models.SET_NULL, null=True, blank=True, related_name="dependents")
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["order", "planned_start"]

    @property
    def is_delayed(self):
        if self.status == self.Status.COMPLETED:
            return bool(self.actual_end and self.actual_end > self.planned_end)
        return self.status == self.Status.DELAYED or (
            timezone.now().date() > self.planned_end and float(self.progress_percent) < 100
        )

    @property
    def duration_days(self):
        return max((self.planned_end - self.planned_start).days, 1)
