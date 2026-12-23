from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    ProgressUpdateViewSet,
    ProjectMilestoneViewSet,
    ProjectTaskViewSet,
    ProjectViewSet,
    SiteIssueViewSet,
)

router = DefaultRouter()
router.register("milestones", ProjectMilestoneViewSet, basename="milestone")
router.register("tasks", ProjectTaskViewSet, basename="task")
router.register("progress-updates", ProgressUpdateViewSet, basename="progress-update")
router.register("issues", SiteIssueViewSet, basename="site-issue")
router.register("", ProjectViewSet, basename="project")

urlpatterns = [path("", include(router.urls))]
