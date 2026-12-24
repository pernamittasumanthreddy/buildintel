from rest_framework import serializers
from .models import InventoryTransaction, Material, Supplier


class SupplierSerializer(serializers.ModelSerializer):
    total_spend = serializers.SerializerMethodField()
    purchase_count = serializers.SerializerMethodField()

    class Meta:
        model = Supplier
        fields = [
            "id", "name", "contact_person", "email", "phone", "address",
            "material_categories", "rating", "is_active", "total_spend",
            "purchase_count", "created_at",
        ]

    def validate_rating(self, value):
        if value < 0 or value > 5:
            raise serializers.ValidationError("Supplier rating must be between 0 and 5.")
        return value

    def get_total_spend(self, obj):
        from django.db.models import Sum
        return float(obj.transactions.filter(transaction_type="purchase").aggregate(t=Sum("total_cost"))["t"] or 0)

    def get_purchase_count(self, obj):
        return obj.transactions.filter(transaction_type="purchase").count()


class MaterialSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(source="primary_supplier.name", read_only=True, default="")
    category_display = serializers.CharField(source="get_category_display", read_only=True)
    is_low_stock = serializers.ReadOnlyField()
    stock_value = serializers.ReadOnlyField()

    class Meta:
        model = Material
        fields = [
            "id", "name", "sku", "category", "category_display", "unit", "unit_price",
            "available_quantity", "minimum_stock_level", "primary_supplier", "supplier_name",
            "warehouse_location", "is_low_stock", "stock_value", "created_at", "updated_at",
        ]


    def validate_unit_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Unit price cannot be negative.")
        return value

    def validate_available_quantity(self, value):
        if value < 0:
            raise serializers.ValidationError("Available quantity cannot be negative.")
        return value

    def validate_minimum_stock_level(self, value):
        if value < 0:
            raise serializers.ValidationError("Minimum stock level cannot be negative.")
        return value


class InventoryTransactionSerializer(serializers.ModelSerializer):
    material_name = serializers.CharField(source="material.name", read_only=True)
    material_unit = serializers.CharField(source="material.unit", read_only=True)
    project_name = serializers.CharField(source="project.name", read_only=True, default="")
    supplier_name = serializers.CharField(source="supplier.name", read_only=True, default="")
    recorded_by_name = serializers.SerializerMethodField()

    class Meta:
        model = InventoryTransaction
        fields = [
            "id", "material", "material_name", "material_unit", "project", "project_name",
            "supplier", "supplier_name", "transaction_type", "quantity", "unit_price",
            "total_cost", "reference_number", "notes", "transaction_date",
            "recorded_by", "recorded_by_name", "created_at",
        ]
        read_only_fields = ["total_cost", "recorded_by", "created_at"]

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError("Quantity must be greater than zero.")
        return value

    def get_recorded_by_name(self, obj):
        return obj.recorded_by.full_name if obj.recorded_by else "System"
