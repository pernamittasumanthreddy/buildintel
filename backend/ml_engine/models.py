from django.conf import settings
from django.db import models
from core.models import TimeStampedModel


class MLModelVersion(TimeStampedModel):
    class ModelType(models.TextChoices):
        COST_OVERRUN = "cost_overrun", "Cost Overrun Prediction"
        DELAY = "delay", "Construction Delay Prediction"
        MATERIAL_DEMAND = "material_demand", "Material Demand Forecasting"
        LABOUR_REQUIREMENT = "labour_requirement", "Labour Requirement Prediction"
        EQUIPMENT_UTILIZATION = "equipment_utilization", "Equipment Utilization Prediction"

    model_type = models.CharField(max_length=40, choices=ModelType.choices, db_index=True)
    version = models.CharField(max_length=40)
    algorithm = models.CharField(max_length=120)
    artifact_path = models.CharField(max_length=255)
    data_source = models.CharField(max_length=60, default="synthetic_development")
    training_samples = models.PositiveIntegerField(default=0)
    metrics = models.JSONField(default=dict)
    feature_importance = models.JSONField(default=dict)
    limitations = models.TextField(
        default="Trained on clearly labeled synthetic development data. Re-train with verified historical company project records before using for contractual commitments."
    )
    is_active = models.BooleanField(default=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_model_type_display()} ({self.version})"


class Prediction(TimeStampedModel):
    class RiskLevel(models.TextChoices):
        LOW = "low", "Low"
        MEDIUM = "medium", "Medium"
        HIGH = "high", "High"
        CRITICAL = "critical", "Critical"

    organization = models.ForeignKey("organizations.Organization", on_delete=models.CASCADE, related_name="predictions")
    project = models.ForeignKey("projects.Project", on_delete=models.SET_NULL, null=True, blank=True, related_name="predictions")
    model_version = models.ForeignKey(MLModelVersion, on_delete=models.SET_NULL, null=True, blank=True, related_name="predictions")
    requested_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    model_type = models.CharField(max_length=40, choices=MLModelVersion.ModelType.choices, db_index=True)
    input_features = models.JSONField(default=dict)
    output_data = models.JSONField(default=dict)
    predicted_value = models.FloatField(null=True, blank=True)
    confidence_score = models.FloatField(default=0.0)
    risk_level = models.CharField(max_length=20, choices=RiskLevel.choices, default=RiskLevel.LOW)
    contributing_factors = models.JSONField(default=list)
    recommendations = models.JSONField(default=list)
    summary = models.TextField(blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["organization", "model_type", "created_at"])]


class DatasetUpload(TimeStampedModel):
    organization = models.ForeignKey("organizations.Organization", on_delete=models.CASCADE, related_name="dataset_uploads")
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    model_type = models.CharField(max_length=40, choices=MLModelVersion.ModelType.choices)
    file = models.FileField(upload_to="ml_datasets/")
    row_count = models.PositiveIntegerField(default=0)
    is_valid = models.BooleanField(default=False)
    validation_report = models.JSONField(default=dict)
    data_label = models.CharField(max_length=80, default="historical_import")

    class Meta:
        ordering = ["-created_at"]
