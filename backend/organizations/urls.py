from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AuditLogViewSet, OrganizationViewSet

router = DefaultRouter()
router.register("audit-logs", AuditLogViewSet, basename="audit-log")
router.register("", OrganizationViewSet, basename="organization")

urlpatterns = [path("", include(router.urls))]
