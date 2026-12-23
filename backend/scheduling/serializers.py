from rest_framework import serializers
from .models import ProjectSchedule, ScheduleActivity


class ScheduleActivitySerializer(serializers.ModelSerializer):
    project_id = serializers.IntegerField(source="schedule.project_id", read_only=True)
    project_name = serializers.CharField(source="schedule.project.name", read_only=True)
    depends_on_name = serializers.CharField(source="depends_on.name", read_only=True, default="")
    is_delayed = serializers.ReadOnlyField()
    duration_days = serializers.ReadOnlyField()

    class Meta:
        model = ScheduleActivity
        fields = [
            "id", "schedule", "project_id", "project_name", "name", "phase",
            "assigned_team", "planned_start", "planned_end", "actual_start",
            "actual_end", "progress_percent", "status", "depends_on",
            "depends_on_name", "order", "is_delayed", "duration_days", "updated_at",
        ]


class ProjectScheduleSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    activities = ScheduleActivitySerializer(many=True, read_only=True)

    class Meta:
        model = ProjectSchedule
        fields = ["id", "project", "project_name", "baseline_start", "baseline_end", "notes", "activities", "updated_at"]
