from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import ContractorAgreementViewSet, ContractorPaymentViewSet, ContractorViewSet

router = DefaultRouter()
router.register("profiles", ContractorViewSet, basename="contractor")
router.register("agreements", ContractorAgreementViewSet, basename="contractor-agreement")
router.register("payments", ContractorPaymentViewSet, basename="contractor-payment")

urlpatterns = [path("", include(router.urls))]
