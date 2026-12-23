from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import ProjectDocumentViewSet

router = DefaultRouter()
router.register("", ProjectDocumentViewSet, basename="document")

urlpatterns = [path("", include(router.urls))]
