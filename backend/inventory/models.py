from django.conf import settings
from django.db import models
from core.models import OrgScopedModel, TimeStampedModel


class Supplier(OrgScopedModel):
    name = models.CharField(max_length=200)
    contact_person = models.CharField(max_length=150, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=40, blank=True)
    address = models.TextField(blank=True)
    material_categories = models.CharField(max_length=255, blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=1, default=4.5)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


class Material(OrgScopedModel):
    class Category(models.TextChoices):
        CEMENT = "cement", "Cement"
        STEEL = "steel", "Steel"
        SAND = "sand", "Sand"
        BRICKS = "bricks", "Bricks"
        AGGREGATES = "aggregates", "Aggregates"
        PAINT = "paint", "Paint"
        TILES = "tiles", "Tiles"
        TIMBER = "timber", "Timber"
        ELECTRICAL = "electrical", "Electrical"
        PLUMBING = "plumbing", "Plumbing"
        OTHER = "other", "Other"

    name = models.CharField(max_length=180)
    sku = models.CharField(max_length=60, db_index=True)
    category = models.CharField(max_length=32, choices=Category.choices, default=Category.OTHER)
    unit = models.CharField(max_length=40, default="units")
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    available_quantity = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    minimum_stock_level = models.DecimalField(max_digits=14, decimal_places=2, default=50)
    primary_supplier = models.ForeignKey(Supplier, on_delete=models.SET_NULL, null=True, blank=True, related_name="materials")
    warehouse_location = models.CharField(max_length=150, blank=True)

    class Meta:
        ordering = ["name"]
        unique_together = [("organization", "sku")]

    @property
    def is_low_stock(self):
        return self.available_quantity <= self.minimum_stock_level

    @property
    def stock_value(self):
        return float(self.available_quantity * self.unit_price)

    def __str__(self):
        return f"{self.name} ({self.available_quantity} {self.unit})"


class InventoryTransaction(TimeStampedModel):
    class TransactionType(models.TextChoices):
        PURCHASE = "purchase", "Purchase"
        CONSUMPTION = "consumption", "Consumption"
        ADJUSTMENT = "adjustment", "Adjustment"
        RETURN = "return", "Return"

    material = models.ForeignKey(Material, on_delete=models.CASCADE, related_name="transactions")
    project = models.ForeignKey("projects.Project", on_delete=models.SET_NULL, null=True, blank=True, related_name="inventory_transactions")
    supplier = models.ForeignKey(Supplier, on_delete=models.SET_NULL, null=True, blank=True, related_name="transactions")
    transaction_type = models.CharField(max_length=20, choices=TransactionType.choices, db_index=True)
    quantity = models.DecimalField(max_digits=14, decimal_places=2)
    unit_price = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total_cost = models.DecimalField(max_digits=15, decimal_places=2, default=0)
    reference_number = models.CharField(max_length=80, blank=True)
    notes = models.TextField(blank=True)
    transaction_date = models.DateField()
    recorded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ["-transaction_date", "-created_at"]
        indexes = [models.Index(fields=["material", "transaction_type"])]

    def save(self, *args, **kwargs):
        from decimal import Decimal
        if not self.unit_price:
            self.unit_price = self.material.unit_price
        self.total_cost = Decimal(str(self.quantity)) * Decimal(str(self.unit_price))
        super().save(*args, **kwargs)
