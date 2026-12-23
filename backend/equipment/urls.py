from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import EquipmentAssignmentViewSet, EquipmentViewSet, MaintenanceRecordViewSet

router = DefaultRouter()
router.register("assets", EquipmentViewSet, basename="equipment")
router.register("assignments", EquipmentAssignmentViewSet, basename="equipment-assignment")
router.register("maintenance", MaintenanceRecordViewSet, basename="maintenance-record")

urlpatterns = [path("", include(router.urls))]
