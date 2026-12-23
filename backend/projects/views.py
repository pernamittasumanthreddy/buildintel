from django.utils import timezone
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.permissions import RoleAllowedPermission, RoleConstants, get_org_queryset, log_audit
from .models import (
    ProgressUpdate,
    Project,
    ProjectHistory,
    ProjectMember,
    ProjectMilestone,
    ProjectStatus,
    ProjectTask,
    SiteIssue,
)
from .serializers import (
    ProgressUpdateSerializer,
    ProjectDetailSerializer,
    ProjectMemberSerializer,
    ProjectMilestoneSerializer,
    ProjectSerializer,
    ProjectTaskSerializer,
    SiteIssueSerializer,
)


class ProjectViewSet(viewsets.ModelViewSet):
    permission_classes = [RoleAllowedPermission]
    allowed_write_roles = (RoleConstants.SUPER_ADMIN, RoleConstants.PROJECT_MANAGER)
    filterset_fields = ["status", "project_type", "manager"]
    search_fields = ["name", "code", "location", "city", "client_name"]
    ordering_fields = ["created_at", "start_date", "expected_completion_date", "estimated_budget", "completion_percent"]

    def get_queryset(self):
        qs = Project.objects.select_related("manager", "organization").prefetch_related(
            "milestones", "tasks", "site_issues", "expenses"
        )
        qs = get_org_queryset(qs, self.request.user)
        if self.request.user.role == RoleConstants.CONTRACTOR:
            qs = qs.filter(members__user=self.request.user).distinct()
        return qs

    def get_serializer_class(self):
        if self.action == "retrieve":
            return ProjectDetailSerializer
        return ProjectSerializer

    def perform_create(self, serializer):
        org = self.request.user.organization
        project = serializer.save(
            organization=org,
            created_by=self.request.user,
            manager=serializer.validated_data.get("manager") or self.request.user,
        )
        ProjectHistory.objects.create(
            project=project,
            actor=self.request.user,
            event_type="created",
            description=f"Project '{project.name}' ({project.code}) created.",
        )
        log_audit(self.request.user, "create", "Project", project.id, f"Created project {project.name}", request=self.request)

    def perform_update(self, serializer):
        project = serializer.save()
        ProjectHistory.objects.create(
            project=project,
            actor=self.request.user,
            event_type="updated",
            description=f"Project updated (Status: {project.get_status_display()}, Completion: {project.completion_percent}%).",
        )
        log_audit(self.request.user, "update", "Project", project.id, f"Updated project {project.name}", request=self.request)

    def perform_destroy(self, instance):
        instance.soft_delete()
        log_audit(self.request.user, "delete", "Project", instance.id, f"Deleted project {instance.name}", request=self.request)

    @action(detail=True, methods=["post"])
    def archive(self, request, pk=None):
        project = self.get_object()
        project.status = ProjectStatus.ARCHIVED
        project.save(update_fields=["status", "updated_at"])
        ProjectHistory.objects.create(
            project=project, actor=request.user, event_type="archived", description="Project archived."
        )
        return Response(ProjectSerializer(project).data)

    @action(detail=True, methods=["post"], url_path="assign-member")
    def assign_member(self, request, pk=None):
        project = self.get_object()
        serializer = ProjectMemberSerializer(data={**request.data, "project": project.id})
        serializer.is_valid(raise_exception=True)
        member, created = ProjectMember.objects.update_or_create(
            project=project,
            user=serializer.validated_data["user"],
            defaults={"role_on_project": serializer.validated_data.get("role_on_project", "Member")},
        )
        ProjectHistory.objects.create(
            project=project,
            actor=request.user,
            event_type="member_assigned",
            description=f"Assigned {member.user.full_name} as {member.role_on_project}.",
        )
        return Response(ProjectMemberSerializer(member).data, status=201 if created else 200)


class ProjectMilestoneViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectMilestoneSerializer
    filterset_fields = ["project", "status"]
    search_fields = ["title", "description"]

    def get_queryset(self):
        return get_org_queryset(
            ProjectMilestone.objects.select_related("project"),
            self.request.user,
            org_field="project__organization",
        )

    def perform_update(self, serializer):
        milestone = serializer.save()
        if milestone.status == "completed" and not milestone.completed_date:
            milestone.completed_date = timezone.now().date()
            milestone.save(update_fields=["completed_date"])


class ProjectTaskViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectTaskSerializer
    filterset_fields = ["project", "status", "priority", "assigned_to"]
    search_fields = ["title", "description"]

    def get_queryset(self):
        qs = get_org_queryset(
            ProjectTask.objects.select_related("project", "assigned_to"),
            self.request.user,
            org_field="project__organization",
        )
        if self.request.user.role == RoleConstants.CONTRACTOR:
            qs = qs.filter(assigned_to=self.request.user)
        return qs


class ProgressUpdateViewSet(viewsets.ModelViewSet):
    serializer_class = ProgressUpdateSerializer
    filterset_fields = ["project", "date"]
    search_fields = ["summary", "work_completed"]

    def get_queryset(self):
        return get_org_queryset(
            ProgressUpdate.objects.select_related("project", "reported_by"),
            self.request.user,
            org_field="project__organization",
        )

    def perform_create(self, serializer):
        update = serializer.save(reported_by=self.request.user)
        project = update.project
        project.completion_percent = update.progress_percent
        if update.planned_percent:
            project.planned_progress_percent = update.planned_percent
        if update.weather_delay_hours:
            project.weather_delay_days += int(float(update.weather_delay_hours) // 8)
        project.save(update_fields=["completion_percent", "planned_progress_percent", "weather_delay_days", "updated_at"])
        ProjectHistory.objects.create(
            project=project,
            actor=self.request.user,
            event_type="progress_update",
            description=f"Daily progress logged at {update.progress_percent}%: {update.summary[:120]}",
        )


class SiteIssueViewSet(viewsets.ModelViewSet):
    serializer_class = SiteIssueSerializer
    filterset_fields = ["project", "status", "severity", "category"]
    search_fields = ["title", "description"]

    def get_queryset(self):
        return get_org_queryset(
            SiteIssue.objects.select_related("project", "reported_by"),
            self.request.user,
            org_field="project__organization",
        )

    def perform_create(self, serializer):
        serializer.save(reported_by=self.request.user)

    def perform_update(self, serializer):
        issue = serializer.save()
        if issue.status in ("resolved", "closed") and not issue.resolved_at:
            issue.resolved_at = timezone.now()
            issue.save(update_fields=["resolved_at"])
