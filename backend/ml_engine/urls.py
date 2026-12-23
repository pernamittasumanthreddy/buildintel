from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    DatasetUploadViewSet,
    MLModelVersionViewSet,
    PredictCostOverrunView,
    PredictDelayView,
    PredictionHistoryViewSet,
    PredictResourcesView,
)

router = DefaultRouter()
router.register("models", MLModelVersionViewSet, basename="ml-model")
router.register("history", PredictionHistoryViewSet, basename="prediction-history")
router.register("datasets", DatasetUploadViewSet, basename="ml-dataset")

urlpatterns = [
    path("predict/cost-overrun/", PredictCostOverrunView.as_view(), name="predict-cost-overrun"),
    path("predict/delay/", PredictDelayView.as_view(), name="predict-delay"),
    path("predict/resources/", PredictResourcesView.as_view(), name="predict-resources"),
    path("", include(router.urls)),
]
