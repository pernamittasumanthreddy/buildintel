from rest_framework import serializers
from .models import Attendance, Labourer, WageRecord


class LabourerSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="current_project.name", read_only=True, default="")
    skill_level_display = serializers.CharField(source="get_skill_level_display", read_only=True)
    availability_display = serializers.CharField(source="get_availability_display", read_only=True)

    class Meta:
        model = Labourer
        fields = [
            "id", "employee_code", "full_name", "category", "skill_level", "skill_level_display",
            "phone", "daily_wage", "hourly_rate", "availability", "availability_display",
            "current_project", "project_name", "joined_date", "created_at",
        ]


    def validate_daily_wage(self, value):
        if value < 0:
            raise serializers.ValidationError("Daily wage cannot be negative.")
        return value

    def validate_hourly_rate(self, value):
        if value < 0:
            raise serializers.ValidationError("Hourly rate cannot be negative.")
        return value


class AttendanceSerializer(serializers.ModelSerializer):
    labourer_name = serializers.CharField(source="labourer.full_name", read_only=True)
    project_name = serializers.CharField(source="project.name", read_only=True)

    class Meta:
        model = Attendance
        fields = [
            "id", "labourer", "labourer_name", "project", "project_name",
            "date", "status", "hours_worked", "overtime_hours", "notes", "created_at",
        ]


    def validate_hours_worked(self, value):
        if value < 0 or value > 24:
            raise serializers.ValidationError("Hours worked must be between 0 and 24.")
        return value

    def validate_overtime_hours(self, value):
        if value < 0 or value > 16:
            raise serializers.ValidationError("Overtime hours must be between 0 and 16.")
        return value


class WageRecordSerializer(serializers.ModelSerializer):
    labourer_name = serializers.CharField(source="labourer.full_name", read_only=True)
    project_name = serializers.CharField(source="project.name", read_only=True)

    class Meta:
        model = WageRecord
        fields = [
            "id", "labourer", "labourer_name", "project", "project_name",
            "period_start", "period_end", "days_worked", "total_hours", "overtime_hours",
            "gross_amount", "deductions", "net_amount", "payment_status", "paid_date", "created_at",
        ]
        read_only_fields = ["net_amount", "created_at"]

    def validate(self, attrs):
        start = attrs.get("period_start", getattr(self.instance, "period_start", None))
        end = attrs.get("period_end", getattr(self.instance, "period_end", None))
        if start and end and end < start:
            raise serializers.ValidationError({"period_end": "Period end date must be on or after start date."})
        deductions = attrs.get("deductions")
        if deductions is not None and float(deductions) < 0:
            raise serializers.ValidationError({"deductions": "Deductions cannot be negative."})
        return attrs
