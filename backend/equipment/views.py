from django.db.models import Avg
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.permissions import create_notification, get_org_queryset
from .models import Equipment, EquipmentAssignment, MaintenanceRecord
from .serializers import (
    EquipmentAssignmentSerializer,
    EquipmentSerializer,
    MaintenanceRecordSerializer,
)


class EquipmentViewSet(viewsets.ModelViewSet):
    serializer_class = EquipmentSerializer
    filterset_fields = ["status", "category"]
    search_fields = ["name", "asset_code", "manufacturer", "category"]

    def get_queryset(self):
        return get_org_queryset(Equipment.objects.all(), self.request.user)

    def perform_create(self, serializer):
        serializer.save(organization=self.request.user.organization)

    def perform_destroy(self, instance):
        instance.soft_delete()

    @action(detail=False, methods=["get"])
    def summary(self, request):
        qs = self.get_queryset()
        avg_util = qs.aggregate(a=Avg("utilization_percent"))["a"] or 0
        underutilized = qs.filter(status="in_use", utilization_percent__lt=45).count()
        return Response({
            "total_equipment": qs.count(),
            "in_use": qs.filter(status="in_use").count(),
            "available": qs.filter(status="available").count(),
            "maintenance": qs.filter(status="maintenance").count(),
            "underutilized": underutilized,
            "avg_utilization_percent": round(float(avg_util), 1),
        })


class EquipmentAssignmentViewSet(viewsets.ModelViewSet):
    serializer_class = EquipmentAssignmentSerializer
    filterset_fields = ["equipment", "project"]

    def get_queryset(self):
        return get_org_queryset(
            EquipmentAssignment.objects.select_related("equipment", "project"),
            self.request.user,
            org_field="equipment__organization",
        )

    def perform_create(self, serializer):
        assignment = serializer.save()
        eq = assignment.equipment
        eq.status = "in_use"
        eq.total_hours_logged += assignment.hours_used
        eq.save(update_fields=["status", "total_hours_logged", "updated_at"])


class MaintenanceRecordViewSet(viewsets.ModelViewSet):
    serializer_class = MaintenanceRecordSerializer
    filterset_fields = ["equipment", "maintenance_type", "is_completed"]

    def get_queryset(self):
        return get_org_queryset(
            MaintenanceRecord.objects.select_related("equipment"),
            self.request.user,
            org_field="equipment__organization",
        )

    def perform_create(self, serializer):
        record = serializer.save()
        if not record.is_completed:
            create_notification(
                organization=record.equipment.organization,
                title=f"Maintenance Scheduled: {record.equipment.name}",
                message=f"{record.get_maintenance_type_display()} scheduled for {record.scheduled_date}.",
                notification_type="equipment_maintenance",
                severity="info",
                link="/equipment",
            )
