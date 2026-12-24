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


    def validate(self, attrs):
        start = attrs.get("planned_start", getattr(self.instance, "planned_start", None))
        end = attrs.get("planned_end", getattr(self.instance, "planned_end", None))
        if start and end and end < start:
            raise serializers.ValidationError({"planned_end": "Planned end date must be on or after planned start date."})
        dep = attrs.get("depends_on")
        if dep and self.instance and dep.id == self.instance.id:
            raise serializers.ValidationError({"depends_on": "An activity cannot depend on itself."})
        prog = attrs.get("progress_percent")
        if prog is not None and (float(prog) < 0 or float(prog) > 100):
            raise serializers.ValidationError({"progress_percent": "Progress percent must be between 0 and 100."})
        return attrs


class ProjectScheduleSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    activities = ScheduleActivitySerializer(many=True, read_only=True)

    class Meta:
        model = ProjectSchedule
        fields = ["id", "project", "project_name", "baseline_start", "baseline_end", "notes", "activities", "updated_at"]

    def validate(self, attrs):
        start = attrs.get("baseline_start", getattr(self.instance, "baseline_start", None))
        end = attrs.get("baseline_end", getattr(self.instance, "baseline_end", None))
        if start and end and end < start:
            raise serializers.ValidationError({"baseline_end": "Baseline end date must be on or after start date."})
        return attrs
