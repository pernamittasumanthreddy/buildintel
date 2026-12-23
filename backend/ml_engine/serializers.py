from rest_framework import serializers
from .models import DatasetUpload, MLModelVersion, Prediction


class MLModelVersionSerializer(serializers.ModelSerializer):
    model_type_display = serializers.CharField(source="get_model_type_display", read_only=True)

    class Meta:
        model = MLModelVersion
        fields = [
            "id", "model_type", "model_type_display", "version", "algorithm",
            "data_source", "training_samples", "metrics", "feature_importance",
            "limitations", "is_active", "created_at",
        ]


class PredictionSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True, default="Custom Scenario")
    model_type_display = serializers.CharField(source="get_model_type_display", read_only=True)
    requested_by_name = serializers.SerializerMethodField()
    model_version_tag = serializers.CharField(source="model_version.version", read_only=True, default="latest")

    class Meta:
        model = Prediction
        fields = [
            "id", "project", "project_name", "model_type", "model_type_display",
            "model_version_tag", "requested_by", "requested_by_name", "input_features",
            "output_data", "predicted_value", "confidence_score", "risk_level",
            "contributing_factors", "recommendations", "summary", "created_at",
        ]

    def get_requested_by_name(self, obj):
        return obj.requested_by.full_name if obj.requested_by else "System"


class DatasetUploadSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = DatasetUpload
        fields = [
            "id", "model_type", "file", "row_count", "is_valid",
            "validation_report", "data_label", "uploaded_by_name", "created_at",
        ]
        read_only_fields = ["row_count", "is_valid", "validation_report", "created_at"]

    def get_uploaded_by_name(self, obj):
        return obj.uploaded_by.full_name if obj.uploaded_by else "System"
