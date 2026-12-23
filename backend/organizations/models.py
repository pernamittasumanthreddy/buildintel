from django.conf import settings
from django.db import models
from core.models import SoftDeleteModel, TimeStampedModel


class Organization(SoftDeleteModel):
    name = models.CharField(max_length=200, unique=True)
    slug = models.SlugField(max_length=220, unique=True)
    registration_number = models.CharField(max_length=100, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=40, blank=True)
    website = models.URLField(blank=True)
    address = models.TextField(blank=True)
    city = models.CharField(max_length=120, blank=True)
    country = models.CharField(max_length=100, default="United States")
    currency = models.CharField(max_length=10, default="USD")
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class OrganizationSettings(TimeStampedModel):
    organization = models.OneToOneField(
        Organization, on_delete=models.CASCADE, related_name="settings"
    )
    low_stock_alert_enabled = models.BooleanField(default=True)
    budget_overrun_threshold_percent = models.DecimalField(max_digits=5, decimal_places=2, default=10.0)
    delay_warning_days = models.PositiveIntegerField(default=7)
    default_contingency_percent = models.DecimalField(max_digits=5, decimal_places=2, default=8.0)
    fiscal_year_start_month = models.PositiveSmallIntegerField(default=1)
    auto_run_ml_predictions = models.BooleanField(default=True)

    class Meta:
        verbose_name_plural = "Organization settings"

    def __str__(self):
        return f"Settings for {self.organization.name}"


class AuditLog(TimeStampedModel):
    organization = models.ForeignKey(
        Organization, on_delete=models.SET_NULL, null=True, blank=True, related_name="audit_logs"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="audit_logs"
    )
    action = models.CharField(max_length=100, db_index=True)
    entity_type = models.CharField(max_length=100, db_index=True)
    entity_id = models.CharField(max_length=64, blank=True)
    description = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["organization", "created_at"]),
            models.Index(fields=["entity_type", "entity_id"]),
        ]

    def __str__(self):
        return f"{self.action} {self.entity_type} ({self.entity_id})"
