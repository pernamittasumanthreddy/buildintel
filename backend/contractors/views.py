from rest_framework import viewsets
from core.permissions import get_org_queryset
from .models import Contractor, ContractorAgreement, ContractorPayment
from .serializers import (
    ContractorAgreementSerializer,
    ContractorPaymentSerializer,
    ContractorSerializer,
)


class ContractorViewSet(viewsets.ModelViewSet):
    serializer_class = ContractorSerializer
    filterset_fields = ["specialty", "is_active"]
    search_fields = ["company_name", "contact_person", "specialty", "license_number"]

    def get_queryset(self):
        return get_org_queryset(Contractor.objects.all(), self.request.user)

    def perform_create(self, serializer):
        serializer.save(organization=self.request.user.organization)

    def perform_destroy(self, instance):
        instance.soft_delete()


class ContractorAgreementViewSet(viewsets.ModelViewSet):
    serializer_class = ContractorAgreementSerializer
    filterset_fields = ["contractor", "project", "status"]
    search_fields = ["contract_number", "scope_of_work", "contractor__company_name"]

    def get_queryset(self):
        return get_org_queryset(
            ContractorAgreement.objects.select_related("contractor", "project"),
            self.request.user,
            org_field="contractor__organization",
        )


class ContractorPaymentViewSet(viewsets.ModelViewSet):
    serializer_class = ContractorPaymentSerializer
    filterset_fields = ["agreement", "agreement__project", "agreement__contractor"]

    def get_queryset(self):
        return get_org_queryset(
            ContractorPayment.objects.select_related("agreement__contractor", "agreement__project"),
            self.request.user,
            org_field="agreement__contractor__organization",
        )
