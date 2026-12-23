from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import ProjectScheduleViewSet, ScheduleActivityViewSet

router = DefaultRouter()
router.register("schedules", ProjectScheduleViewSet, basename="schedule")
router.register("activities", ScheduleActivityViewSet, basename="schedule-activity")

urlpatterns = [path("", include(router.urls))]
