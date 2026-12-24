from rest_framework import serializers
from .models import Equipment, EquipmentAssignment, MaintenanceRecord


class EquipmentSerializer(serializers.ModelSerializer):
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    is_underutilized = serializers.ReadOnlyField()

    class Meta:
        model = Equipment
        fields = [
            "id", "asset_code", "name", "category", "manufacturer", "model_number",
            "status", "status_display", "daily_rental_rate", "operating_cost_per_hour",
            "utilization_percent", "total_hours_logged", "downtime_hours",
            "last_maintenance_date", "next_maintenance_date", "is_underutilized", "created_at",
        ]


    def validate_utilization_percent(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError("Utilization percent must be between 0 and 100.")
        return value

    def validate_daily_rental_rate(self, value):
        if value < 0:
            raise serializers.ValidationError("Daily rental rate cannot be negative.")
        return value

    def validate_operating_cost_per_hour(self, value):
        if value < 0:
            raise serializers.ValidationError("Operating cost per hour cannot be negative.")
        return value


class EquipmentAssignmentSerializer(serializers.ModelSerializer):
    equipment_name = serializers.CharField(source="equipment.name", read_only=True)
    project_name = serializers.CharField(source="project.name", read_only=True)

    class Meta:
        model = EquipmentAssignment
        fields = [
            "id", "equipment", "equipment_name", "project", "project_name",
            "assigned_from", "assigned_until", "hours_used", "total_operating_cost", "notes", "created_at",
        ]


    def validate(self, attrs):
        start = attrs.get("assigned_from", getattr(self.instance, "assigned_from", None))
        end = attrs.get("assigned_until", getattr(self.instance, "assigned_until", None))
        if start and end and end < start:
            raise serializers.ValidationError({"assigned_until": "End date must be on or after assignment start date."})
        hours = attrs.get("hours_used")
        if hours is not None and float(hours) < 0:
            raise serializers.ValidationError({"hours_used": "Hours used cannot be negative."})
        return attrs


class MaintenanceRecordSerializer(serializers.ModelSerializer):
    equipment_name = serializers.CharField(source="equipment.name", read_only=True)

    class Meta:
        model = MaintenanceRecord
        fields = [
            "id", "equipment", "equipment_name", "maintenance_type", "scheduled_date",
            "completed_date", "cost", "downtime_hours", "technician", "description", "is_completed", "created_at",
        ]

    def validate_cost(self, value):
        if value < 0:
            raise serializers.ValidationError("Maintenance cost cannot be negative.")
        return value

    def validate_downtime_hours(self, value):
        if value < 0:
            raise serializers.ValidationError("Downtime hours cannot be negative.")
        return value
