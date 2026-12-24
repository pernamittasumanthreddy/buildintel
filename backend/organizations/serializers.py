from django.utils.text import slugify
from rest_framework import serializers
from .models import AuditLog, Organization, OrganizationSettings


class OrganizationSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrganizationSettings
        fields = [
            "id",
            "low_stock_alert_enabled",
            "budget_overrun_threshold_percent",
            "delay_warning_days",
            "default_contingency_percent",
            "fiscal_year_start_month",
            "auto_run_ml_predictions",
            "updated_at",
        ]


    def validate_fiscal_year_start_month(self, value):
        if value < 1 or value > 12:
            raise serializers.ValidationError("Fiscal year start month must be between 1 and 12.")
        return value

    def validate_budget_overrun_threshold_percent(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError("Overrun threshold must be between 0 and 100.")
        return value

    def validate_default_contingency_percent(self, value):
        if value < 0 or value > 50:
            raise serializers.ValidationError("Default contingency must be between 0 and 50.")
        return value


class OrganizationSerializer(serializers.ModelSerializer):
    settings = OrganizationSettingsSerializer(read_only=True)
    user_count = serializers.IntegerField(source="users.count", read_only=True)
    project_count = serializers.IntegerField(source="projects.count", read_only=True)

    class Meta:
        model = Organization
        fields = [
            "id",
            "name",
            "slug",
            "registration_number",
            "email",
            "phone",
            "website",
            "address",
            "city",
            "country",
            "currency",
            "is_active",
            "settings",
            "user_count",
            "project_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["slug", "created_at", "updated_at"]

    def validate_currency(self, value):
        code = (value or "").strip().upper()
        if len(code) != 3 or not code.isalpha():
            raise serializers.ValidationError("Currency must be a 3-letter ISO code (e.g., USD, INR, EUR).")
        return code

    def create(self, validated_data):
        base_slug = slugify(validated_data["name"])
        slug = base_slug
        idx = 1
        while Organization.all_objects.filter(slug=slug).exists():
            idx += 1
            slug = f"{base_slug}-{idx}"
        validated_data["slug"] = slug
        org = super().create(validated_data)
        OrganizationSettings.objects.get_or_create(organization=org)
        return org


class AuditLogSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    user_email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = AuditLog
        fields = [
            "id",
            "organization",
            "user",
            "user_name",
            "user_email",
            "action",
            "entity_type",
            "entity_id",
            "description",
            "metadata",
            "ip_address",
            "created_at",
        ]

    def get_user_name(self, obj):
        return obj.user.full_name if obj.user else "System"
