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

    @action(detail=False, methods=["post"], url_path="generate-payroll")
    @transaction.atomic
    def generate_payroll(self, request):
        """Aggregate attendance logs across a date window into calculated WageRecord entries."""
        project_id = request.data.get("project")
        period_start = request.data.get("period_start")
        period_end = request.data.get("period_end")
        if not project_id or not period_start or not period_end:
            return Response(
                {"message": "project, period_start, and period_end are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        project = get_org_queryset(Project.objects.all(), request.user).filter(id=project_id).first()
        if not project:
            return Response({"message": "Project not found."}, status=status.HTTP_404_NOT_FOUND)

        logs = Attendance.objects.filter(
            project=project,
            date__gte=period_start,
            date__lte=period_end,
            labourer__organization=request.user.organization,
        ).exclude(status="absent")

        worker_totals = {}
        for log in logs:
            bucket = worker_totals.setdefault(log.labourer_id, {"labourer": log.labourer, "days": 0.0, "hours": 0.0, "ot": 0.0})
            bucket["days"] += 0.5 if log.status == "half_day" else 1.0
            bucket["hours"] += float(log.hours_worked)
            bucket["ot"] += float(log.overtime_hours)

        created = []
        for data in worker_totals.values():
            rec = WageRecord.objects.create(
                labourer=data["labourer"],
                project=project,
                period_start=period_start,
                period_end=period_end,
                days_worked=data["days"],
                total_hours=data["hours"],
                overtime_hours=data["ot"],
                payment_status="pending",
            )
            created.append(rec)
        return Response({"generated": len(created), "results": WageRecordSerializer(created, many=True).data}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], url_path="mark-paid")
    def mark_paid(self, request, pk=None):
        """Mark a pending wage record as paid with the current date."""
        from django.utils import timezone
        record = self.get_object()
        record.payment_status = "paid"
        record.paid_date = timezone.now().date()
        record.save(update_fields=["payment_status", "paid_date", "updated_at"])
        return Response(WageRecordSerializer(record).data)
