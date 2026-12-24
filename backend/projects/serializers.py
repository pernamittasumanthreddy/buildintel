from rest_framework import serializers
from .models import (
    ProgressUpdate,
    Project,
    ProjectHistory,
    ProjectMember,
    ProjectMilestone,
    ProjectTask,
    SiteIssue,
)


class ProjectMemberSerializer(serializers.ModelSerializer):
    user_name = serializers.CharField(source="user.full_name", read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_role = serializers.CharField(source="user.get_role_display", read_only=True)

    class Meta:
        model = ProjectMember
        fields = ["id", "project", "user", "user_name", "user_email", "user_role", "role_on_project", "assigned_date"]


class ProjectMilestoneSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)

    class Meta:
        model = ProjectMilestone
        fields = [
            "id", "project", "project_name", "title", "description", "due_date",
            "completed_date", "status", "weight_percent", "order", "created_at", "updated_at",
        ]

    def validate_weight_percent(self, value):
        if value <= 0 or value > 100:
            raise serializers.ValidationError("Milestone weight must be between 0 and 100.")
        return value


class ProjectTaskSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    assigned_to_name = serializers.SerializerMethodField()

    class Meta:
        model = ProjectTask
        fields = [
            "id", "project", "project_name", "milestone", "title", "description",
            "assigned_to", "assigned_to_name", "status", "priority", "due_date",
            "completion_percent", "created_at", "updated_at",
        ]

    def validate_completion_percent(self, value):
        if value < 0 or value > 100:
            raise serializers.ValidationError("Completion percent must be between 0 and 100.")
        return value

    def get_assigned_to_name(self, obj):
        return obj.assigned_to.full_name if obj.assigned_to else "Unassigned"


class ProgressUpdateSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    reported_by_name = serializers.SerializerMethodField()

    class Meta:
        model = ProgressUpdate
        fields = [
            "id", "project", "project_name", "reported_by", "reported_by_name", "date",
            "summary", "work_completed", "progress_percent", "planned_percent",
            "workers_on_site", "weather_condition", "weather_delay_hours", "photo", "created_at",
        ]
        read_only_fields = ["reported_by", "created_at"]

    def get_reported_by_name(self, obj):
        return obj.reported_by.full_name if obj.reported_by else "System"


class SiteIssueSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    reported_by_name = serializers.SerializerMethodField()

    class Meta:
        model = SiteIssue
        fields = [
            "id", "project", "project_name", "reported_by", "reported_by_name",
            "title", "description", "category", "severity", "status", "resolved_at", "created_at",
        ]
        read_only_fields = ["reported_by", "created_at"]

    def get_reported_by_name(self, obj):
        return obj.reported_by.full_name if obj.reported_by else "System"


class ProjectHistorySerializer(serializers.ModelSerializer):
    actor_name = serializers.SerializerMethodField()

    class Meta:
        model = ProjectHistory
        fields = ["id", "project", "actor", "actor_name", "event_type", "description", "created_at"]

    def get_actor_name(self, obj):
        return obj.actor.full_name if obj.actor else "System"


class ProjectSerializer(serializers.ModelSerializer):
    manager_name = serializers.SerializerMethodField()
    project_type_display = serializers.CharField(source="get_project_type_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    is_delayed = serializers.ReadOnlyField()
    milestone_count = serializers.IntegerField(source="milestones.count", read_only=True)
    task_count = serializers.IntegerField(source="tasks.count", read_only=True)
    open_issue_count = serializers.SerializerMethodField()
    actual_spent = serializers.SerializerMethodField()
    budget_utilization_percent = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = [
            "id", "organization", "code", "name", "location", "city", "description",
            "project_type", "project_type_display", "status", "status_display", "client_name",
            "area_sqft", "floors", "estimated_duration_days", "start_date",
            "expected_completion_date", "actual_completion_date", "estimated_budget",
            "completion_percent", "planned_progress_percent", "weather_delay_days",
            "manager", "manager_name", "created_by", "is_delayed", "milestone_count",
            "task_count", "open_issue_count", "actual_spent", "budget_utilization_percent",
            "created_at", "updated_at",
        ]
        read_only_fields = ["organization", "created_by", "created_at", "updated_at"]

    def get_manager_name(self, obj):
        return obj.manager.full_name if obj.manager else "Unassigned"

    def get_open_issue_count(self, obj):
        return obj.site_issues.exclude(status__in=["resolved", "closed"]).count()

    def get_actual_spent(self, obj):
        from django.db.models import Sum
        total = obj.expenses.aggregate(total=Sum("amount"))["total"] or 0
        return float(total)

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("expected_completion_date", getattr(self.instance, "expected_completion_date", None))
        if start and end and end < start:
            raise serializers.ValidationError({"expected_completion_date": "Expected completion date must be on or after start date."})
        budget = attrs.get("estimated_budget", getattr(self.instance, "estimated_budget", 0))
        if budget is not None and float(budget) < 0:
            raise serializers.ValidationError({"estimated_budget": "Estimated budget cannot be negative."})
        area = attrs.get("area_sqft", getattr(self.instance, "area_sqft", 1))
        if area is not None and float(area) <= 0:
            raise serializers.ValidationError({"area_sqft": "Area must be greater than zero."})
        return attrs

    def get_budget_utilization_percent(self, obj):
        budget = float(obj.estimated_budget or 0)
        if budget <= 0:
            return 0.0
        return round((self.get_actual_spent(obj) / budget) * 100, 1)


class ProjectDetailSerializer(ProjectSerializer):
    members = ProjectMemberSerializer(many=True, read_only=True)
    milestones = ProjectMilestoneSerializer(many=True, read_only=True)
    history = ProjectHistorySerializer(many=True, read_only=True)

    class Meta(ProjectSerializer.Meta):
        fields = ProjectSerializer.Meta.fields + ["members", "milestones", "history"]
