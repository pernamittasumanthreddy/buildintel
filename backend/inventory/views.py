from django.db import transaction
from django.db.models import F, Sum
from rest_framework import serializers, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from core.permissions import RoleAllowedPermission, RoleConstants, create_notification, get_org_queryset, log_audit
from .models import InventoryTransaction, Material, Supplier
from .serializers import InventoryTransactionSerializer, MaterialSerializer, SupplierSerializer


class SupplierViewSet(viewsets.ModelViewSet):
    serializer_class = SupplierSerializer
    permission_classes = [RoleAllowedPermission]
    allowed_write_roles = (RoleConstants.SUPER_ADMIN, RoleConstants.PROJECT_MANAGER, RoleConstants.INVENTORY_MANAGER)
    search_fields = ["name", "contact_person", "material_categories", "email"]

    def get_queryset(self):
        return get_org_queryset(Supplier.objects.all(), self.request.user)

    def perform_create(self, serializer):
        serializer.save(organization=self.request.user.organization)

    def perform_destroy(self, instance):
        instance.soft_delete()


class MaterialViewSet(viewsets.ModelViewSet):
    serializer_class = MaterialSerializer
    permission_classes = [RoleAllowedPermission]
    allowed_write_roles = (RoleConstants.SUPER_ADMIN, RoleConstants.PROJECT_MANAGER, RoleConstants.INVENTORY_MANAGER)
    filterset_fields = ["category", "primary_supplier"]
    search_fields = ["name", "sku", "warehouse_location"]
    ordering_fields = ["name", "available_quantity", "unit_price"]

    def get_queryset(self):
        return get_org_queryset(Material.objects.select_related("primary_supplier"), self.request.user)

    def perform_create(self, serializer):
        obj = serializer.save(organization=self.request.user.organization)
        log_audit(self.request.user, "create", "Material", obj.id, f"Added material {obj.name}", request=self.request)

    def perform_destroy(self, instance):
        instance.soft_delete()

    @action(detail=False, methods=["get"], url_path="low-stock")
    def low_stock(self, request):
        qs = self.get_queryset().filter(available_quantity__lte=F("minimum_stock_level"))
        return Response(MaterialSerializer(qs, many=True).data)

    @action(detail=False, methods=["get"])
    def summary(self, request):
        qs = self.get_queryset()
        total_items = qs.count()
        low_count = qs.filter(available_quantity__lte=F("minimum_stock_level")).count()
        total_value = sum(m.stock_value for m in qs)
        purchases = InventoryTransaction.objects.filter(
            material__organization=request.user.organization, transaction_type="purchase"
        ).aggregate(t=Sum("total_cost"))["t"] or 0
        return Response({
            "total_materials": total_items,
            "low_stock_count": low_count,
            "total_inventory_value": round(total_value, 2),
            "total_purchase_spend": float(purchases),
        })


class InventoryTransactionViewSet(viewsets.ModelViewSet):
    serializer_class = InventoryTransactionSerializer
    filterset_fields = ["material", "project", "supplier", "transaction_type"]
    search_fields = ["reference_number", "notes", "material__name"]
    ordering_fields = ["transaction_date", "total_cost", "created_at"]

    def get_queryset(self):
        return get_org_queryset(
            InventoryTransaction.objects.select_related("material", "project", "supplier", "recorded_by"),
            self.request.user,
            org_field="material__organization",
        )

    @transaction.atomic
    def perform_create(self, serializer):
        material = serializer.validated_data["material"]
        tx_type = serializer.validated_data["transaction_type"]
        qty = serializer.validated_data["quantity"]

        if tx_type == "consumption" and material.available_quantity < qty:
            raise serializers.ValidationError(
                {"quantity": f"Insufficient stock. Available: {material.available_quantity} {material.unit}"}
            )

        tx = serializer.save(recorded_by=self.request.user)
        if tx_type in ("purchase", "return"):
            material.available_quantity += qty
        elif tx_type == "consumption":
            material.available_quantity -= qty
        elif tx_type == "adjustment":
            material.available_quantity = qty
        material.save(update_fields=["available_quantity", "updated_at"])

        if material.is_low_stock:
            create_notification(
                organization=material.organization,
                title=f"Low Stock Alert: {material.name}",
                message=f"{material.name} dropped to {material.available_quantity} {material.unit} (minimum: {material.minimum_stock_level}).",
                notification_type="low_stock",
                severity="warning",
                project=tx.project,
                link="/inventory",
            )
