from django.contrib import admin
from .models import DatasetUpload, MLModelVersion, Prediction


@admin.register(MLModelVersion)
class MLModelVersionAdmin(admin.ModelAdmin):
    list_display = ("model_type", "version", "algorithm", "data_source", "training_samples", "is_active", "created_at")
    list_filter = ("model_type", "data_source", "is_active")


@admin.register(Prediction)
class PredictionAdmin(admin.ModelAdmin):
    list_display = ("model_type", "project", "risk_level", "predicted_value", "confidence_score", "created_at")
    list_filter = ("model_type", "risk_level", "organization")
    search_fields = ("summary", "project__name")


@admin.register(DatasetUpload)
class DatasetUploadAdmin(admin.ModelAdmin):
    list_display = ("model_type", "data_label", "row_count", "is_valid", "uploaded_by", "created_at")
    list_filter = ("model_type", "is_valid", "organization")
