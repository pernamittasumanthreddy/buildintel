from django.db import transaction
from django.db.models import Sum
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.permissions import get_org_queryset
from projects.models import Project
from .models import Attendance, Labourer, WageRecord
from .serializers import AttendanceSerializer, LabourerSerializer, WageRecordSerializer


class LabourerViewSet(viewsets.ModelViewSet):
    serializer_class = LabourerSerializer
    filterset_fields = ["category", "skill_level", "availability", "current_project"]
    search_fields = ["full_name", "employee_code", "category"]

    def get_queryset(self):
        return get_org_queryset(Labourer.objects.select_related("current_project"), self.request.user)

    def perform_create(self, serializer):
        serializer.save(organization=self.request.user.organization)

    def perform_destroy(self, instance):
        instance.soft_delete()

    @action(detail=False, methods=["get"])
    def summary(self, request):
        qs = self.get_queryset()
        wages_total = WageRecord.objects.filter(
            labourer__organization=request.user.organization
        ).aggregate(t=Sum("net_amount"))["t"] or 0
        return Response({
            "total_workers": qs.count(),
            "available": qs.filter(availability="available").count(),
            "assigned": qs.filter(availability="assigned").count(),
            "on_leave": qs.filter(availability="on_leave").count(),
            "total_wage_expenditure": float(wages_total),
        })


class AttendanceViewSet(viewsets.ModelViewSet):
    serializer_class = AttendanceSerializer
    filterset_fields = ["labourer", "project", "date", "status"]
    search_fields = ["labourer__full_name", "project__name"]

    def get_queryset(self):
        return get_org_queryset(
            Attendance.objects.select_related("labourer", "project"),
            self.request.user,
            org_field="labourer__organization",
        )

    @action(detail=False, methods=["post"], url_path="bulk-mark")
    @transaction.atomic
    def bulk_mark(self, request):
        """Mark or update attendance for multiple workers on a project/date in one atomic call."""
        project_id = request.data.get("project")
        att_date = request.data.get("date")
        entries = request.data.get("entries", [])
        if not project_id or not att_date or not isinstance(entries, list) or not entries:
            return Response(
                {"message": "project, date, and a non-empty entries list are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        project = get_org_queryset(Project.objects.all(), request.user).filter(id=project_id).first()
        if not project:
            return Response({"message": "Project not found in your organization."}, status=status.HTTP_404_NOT_FOUND)

        allowed_workers = set(
            get_org_queryset(Labourer.objects.all(), request.user).values_list("id", flat=True)
        )
        saved = []
        for entry in entries:
            worker_id = int(entry.get("labourer", 0))
            if worker_id not in allowed_workers:
                continue
            obj, _ = Attendance.objects.update_or_create(
                labourer_id=worker_id,
                date=att_date,
                defaults={
                    "project": project,
                    "status": entry.get("status", "present"),
                    "hours_worked": entry.get("hours_worked", 8.0),
                    "overtime_hours": entry.get("overtime_hours", 0.0),
                    "notes": entry.get("notes", ""),
                },
            )
            saved.append(obj)
        return Response({"updated": len(saved), "results": AttendanceSerializer(saved, many=True).data})


class WageRecordViewSet(viewsets.ModelViewSet):
    serializer_class = WageRecordSerializer
    filterset_fields = ["labourer", "project", "payment_status"]
    search_fields = ["labourer__full_name"]

    def get_queryset(self):
        return get_org_queryset(
            WageRecord.objects.select_related("labourer", "project"),
            self.request.user,
            org_field="labourer__organization",
        )
