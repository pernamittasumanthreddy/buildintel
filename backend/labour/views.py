from django.db.models import Sum
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.permissions import get_org_queryset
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
