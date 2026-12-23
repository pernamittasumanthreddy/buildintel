from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.permissions import create_notification, get_org_queryset
from .models import ProjectSchedule, ScheduleActivity
from .serializers import ProjectScheduleSerializer, ScheduleActivitySerializer


class ProjectScheduleViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectScheduleSerializer
    filterset_fields = ["project"]

    def get_queryset(self):
        return get_org_queryset(
            ProjectSchedule.objects.select_related("project").prefetch_related("activities__depends_on"),
            self.request.user,
            org_field="project__organization",
        )


class ScheduleActivityViewSet(viewsets.ModelViewSet):
    serializer_class = ScheduleActivitySerializer
    filterset_fields = ["schedule", "schedule__project", "status", "phase"]
    search_fields = ["name", "phase", "assigned_team"]

    def get_queryset(self):
        return get_org_queryset(
            ScheduleActivity.objects.select_related("schedule__project", "depends_on"),
            self.request.user,
            org_field="schedule__project__organization",
        )

    @action(detail=True, methods=["post"])
    def reschedule(self, request, pk=None):
        activity = self.get_object()
        planned_start = request.data.get("planned_start")
        planned_end = request.data.get("planned_end")
        if planned_start:
            activity.planned_start = planned_start
        if planned_end:
            activity.planned_end = planned_end
        activity.save(update_fields=["planned_start", "planned_end", "updated_at"])
        create_notification(
            organization=activity.schedule.project.organization,
            title=f"Activity Rescheduled: {activity.name}",
            message=f"Updated dates to {activity.planned_start} → {activity.planned_end}.",
            notification_type="project_delay",
            severity="info",
            project=activity.schedule.project,
            link="/scheduling",
        )
        return Response(ScheduleActivitySerializer(activity).data)
