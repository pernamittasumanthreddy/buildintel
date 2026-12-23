from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from core.permissions import IsSuperAdmin, RoleConstants, log_audit
from .models import AuditLog, Organization, OrganizationSettings
from .serializers import AuditLogSerializer, OrganizationSerializer, OrganizationSettingsSerializer


class OrganizationViewSet(viewsets.ModelViewSet):
    serializer_class = OrganizationSerializer
    search_fields = ["name", "city", "country", "email"]
    ordering_fields = ["name", "created_at"]

    def get_queryset(self):
        user = self.request.user
        if user.role == RoleConstants.SUPER_ADMIN or user.is_superuser:
            return Organization.objects.select_related("settings").all()
        if user.organization_id:
            return Organization.objects.select_related("settings").filter(id=user.organization_id)
        return Organization.objects.none()

    def get_permissions(self):
        if self.action in ("create", "destroy"):
            return [IsSuperAdmin()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        org = serializer.save()
        log_audit(self.request.user, "create", "Organization", org.id, f"Created organization {org.name}", request=self.request)

    def perform_destroy(self, instance):
        instance.soft_delete()
        log_audit(self.request.user, "delete", "Organization", instance.id, f"Archived organization {instance.name}", request=self.request)

    @action(detail=True, methods=["get", "patch"], url_path="settings")
    def org_settings(self, request, pk=None):
        org = self.get_object()
        settings_obj, _ = OrganizationSettings.objects.get_or_create(organization=org)
        if request.method == "GET":
            return Response(OrganizationSettingsSerializer(settings_obj).data)
        if request.user.role not in (RoleConstants.SUPER_ADMIN, RoleConstants.PROJECT_MANAGER):
            return Response({"message": "Insufficient permissions."}, status=403)
        serializer = OrganizationSettingsSerializer(settings_obj, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        log_audit(request.user, "update", "OrganizationSettings", org.id, f"Updated settings for {org.name}", request=request)
        return Response(serializer.data)


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    filterset_fields = ["action", "entity_type"]
    search_fields = ["description", "entity_type", "user__email"]
    ordering_fields = ["created_at"]

    def get_queryset(self):
        user = self.request.user
        qs = AuditLog.objects.select_related("user", "organization")
        if user.role == RoleConstants.SUPER_ADMIN or user.is_superuser:
            return qs
        if user.organization_id:
            return qs.filter(organization_id=user.organization_id)
        return qs.none()
