from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import AttendanceViewSet, LabourerViewSet, WageRecordViewSet

router = DefaultRouter()
router.register("workers", LabourerViewSet, basename="labourer")
router.register("attendance", AttendanceViewSet, basename="attendance")
router.register("wages", WageRecordViewSet, basename="wage-record")

urlpatterns = [path("", include(router.urls))]
