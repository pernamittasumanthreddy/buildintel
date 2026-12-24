from django.contrib import admin
from .models import InventoryTransaction, Material, Supplier


@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ("name", "contact_person", "email", "rating", "is_active", "organization")
    list_filter = ("is_active", "organization")
    search_fields = ("name", "contact_person", "material_categories")


@admin.register(Material)
class MaterialAdmin(admin.ModelAdmin):
    list_display = ("sku", "name", "category", "available_quantity", "minimum_stock_level", "unit", "unit_price")
    list_filter = ("category", "organization")
    search_fields = ("sku", "name", "warehouse_location")


@admin.register(InventoryTransaction)
class InventoryTransactionAdmin(admin.ModelAdmin):
    list_display = ("material", "project", "transaction_type", "quantity", "total_cost", "transaction_date")
    list_filter = ("transaction_type", "transaction_date")
    search_fields = ("reference_number", "material__name")
