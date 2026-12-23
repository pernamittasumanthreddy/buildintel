from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from core.permissions import IsSuperAdmin, RoleConstants, log_audit
from .models import Role, User
from .serializers import (
    ChangePasswordSerializer,
    LoginSerializer,
    RegisterSerializer,
    UserCreateUpdateSerializer,
    UserSerializer,
)

ROLE_PERMISSIONS_MAP = {
    Role.SUPER_ADMIN: [
        "manage_users", "manage_organizations", "manage_projects", "manage_inventory",
        "manage_labour", "manage_equipment", "manage_budgets", "manage_schedules",
        "manage_contractors", "manage_documents", "view_analytics", "run_predictions",
        "retrain_models", "export_reports", "manage_settings",
    ],
    Role.PROJECT_MANAGER: [
        "manage_projects", "manage_budgets", "manage_schedules", "manage_contractors",
        "view_inventory", "view_labour", "view_equipment", "manage_documents",
        "view_analytics", "run_predictions", "export_reports",
    ],
    Role.SITE_ENGINEER: [
        "view_projects", "update_progress", "record_consumption", "report_issues",
        "view_equipment", "manage_documents", "view_schedules",
    ],
    Role.INVENTORY_MANAGER: [
        "manage_inventory", "view_projects", "manage_suppliers", "export_reports",
    ],
    Role.CONTRACTOR: [
        "view_assigned_projects", "manage_assigned_tasks", "update_work_progress",
        "view_schedules", "submit_reports",
    ],
}


class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        log_audit(user, "register", "User", user.id, f"Registered account {user.email}", request=request)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
                "permissions": ROLE_PERMISSIONS_MAP.get(user.role, []),
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        log_audit(user, "login", "User", user.id, f"User {user.email} signed in", request=request)
        return Response(
            {
                "access": serializer.validated_data["access"],
                "refresh": serializer.validated_data["refresh"],
                "user": UserSerializer(user).data,
                "permissions": ROLE_PERMISSIONS_MAP.get(user.role, []),
            }
        )


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh_token = request.data.get("refresh")
        if refresh_token:
            try:
                token = RefreshToken(refresh_token)
                token.blacklist()
            except Exception:
                pass
        log_audit(request.user, "logout", "User", request.user.id, "User signed out", request=request)
        return Response({"message": "Signed out successfully."})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            {
                "user": UserSerializer(request.user).data,
                "permissions": ROLE_PERMISSIONS_MAP.get(request.user.role, []),
            }
        )

    def patch(self, request):
        allowed = {"first_name", "last_name", "phone", "job_title", "avatar_color"}
        data = {k: v for k, v in request.data.items() if k in allowed}
        serializer = UserSerializer(request.user, data=data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"user": serializer.data})


class ChangePasswordView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not request.user.check_password(serializer.validated_data["old_password"]):
            return Response({"message": "Current password is incorrect."}, status=400)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        log_audit(request.user, "password_change", "User", request.user.id, "Changed password", request=request)
        return Response({"message": "Password updated successfully."})


class RoleListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(
            [
                {
                    "value": value,
                    "label": label,
                    "permissions": ROLE_PERMISSIONS_MAP.get(value, []),
                }
                for value, label in Role.choices
            ]
        )


class UserViewSet(viewsets.ModelViewSet):
    search_fields = ["email", "first_name", "last_name", "job_title"]
    filterset_fields = ["role", "is_active", "organization"]
    ordering_fields = ["created_at", "first_name", "email"]

    def get_queryset(self):
        user = self.request.user
        qs = User.objects.select_related("organization").all()
        if user.role == RoleConstants.SUPER_ADMIN or user.is_superuser:
            return qs
        if user.organization_id:
            return qs.filter(organization_id=user.organization_id)
        return qs.filter(id=user.id)

    def get_serializer_class(self):
        if self.action in ("create", "update", "partial_update"):
            return UserCreateUpdateSerializer
        return UserSerializer

    def get_permissions(self):
        if self.action in ("create", "update", "partial_update", "destroy"):
            return [IsSuperAdmin()]
        return [IsAuthenticated()]

    def perform_create(self, serializer):
        org = serializer.validated_data.get("organization") or self.request.user.organization
        obj = serializer.save(organization=org)
        log_audit(self.request.user, "create", "User", obj.id, f"Created user {obj.email}", request=self.request)

    def perform_update(self, serializer):
        obj = serializer.save()
        log_audit(self.request.user, "update", "User", obj.id, f"Updated user {obj.email}", request=self.request)

    @action(detail=True, methods=["post"], url_path="toggle-active")
    def toggle_active(self, request, pk=None):
        if request.user.role != RoleConstants.SUPER_ADMIN and not request.user.is_superuser:
            return Response({"message": "Admin access required."}, status=403)
        target = self.get_object()
        target.is_active = not target.is_active
        target.save(update_fields=["is_active"])
        return Response(UserSerializer(target).data)
