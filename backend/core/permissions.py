from rest_framework.permissions import BasePermission, SAFE_METHODS


class RoleConstants:
    SUPER_ADMIN = "super_admin"
    PROJECT_MANAGER = "project_manager"
    SITE_ENGINEER = "site_engineer"
    INVENTORY_MANAGER = "inventory_manager"
    CONTRACTOR = "contractor"

    ALL = [SUPER_ADMIN, PROJECT_MANAGER, SITE_ENGINEER, INVENTORY_MANAGER, CONTRACTOR]


class IsSuperAdmin(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.role == RoleConstants.SUPER_ADMIN or request.user.is_superuser)
        )


class IsAdminOrProjectManager(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in (RoleConstants.SUPER_ADMIN, RoleConstants.PROJECT_MANAGER)
        )


class IsAdminOrPMReadOtherwise(BasePermission):
    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False
        if request.method in SAFE_METHODS:
            return True
        return request.user.role in (RoleConstants.SUPER_ADMIN, RoleConstants.PROJECT_MANAGER)


class RoleAllowedPermission(BasePermission):
    """
    Allows views to define:
      - allowed_read_roles: tuple/set of roles allowed for SAFE_METHODS
      - allowed_write_roles: tuple/set of roles allowed for write methods
    Super admins always have access.
    """

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False
        if user.role == RoleConstants.SUPER_ADMIN or user.is_superuser:
            return True
        if request.method in SAFE_METHODS:
            roles = getattr(view, "allowed_read_roles", None)
            return True if roles is None else user.role in roles
        roles = getattr(view, "allowed_write_roles", None)
        return True if roles is None else user.role in roles


def get_org_queryset(queryset, user, org_field="organization"):
    """Enforce strict organization-level data isolation."""
    if not user or not user.is_authenticated:
        return queryset.none()
    if user.role == RoleConstants.SUPER_ADMIN or user.is_superuser:
        return queryset
    if not user.organization_id:
        return queryset.none()
    return queryset.filter(**{org_field: user.organization_id})


def log_audit(user, action, entity_type, entity_id="", description="", metadata=None, request=None):
    from organizations.models import AuditLog

    ip = None
    if request:
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
        ip = forwarded.split(",")[0].strip() if forwarded else request.META.get("REMOTE_ADDR")
    AuditLog.objects.create(
        organization=getattr(user, "organization", None) if user and user.is_authenticated else None,
        user=user if user and user.is_authenticated else None,
        action=action,
        entity_type=entity_type,
        entity_id=str(entity_id),
        description=description,
        metadata=metadata or {},
        ip_address=ip,
    )


def create_notification(
    organization,
    title,
    message,
    notification_type="general",
    severity="info",
    recipient=None,
    project=None,
    link="",
):
    from notifications.models import Notification

    return Notification.objects.create(
        organization=organization,
        recipient=recipient,
        project=project,
        title=title,
        message=message,
        notification_type=notification_type,
        severity=severity,
        link=link,
    )
