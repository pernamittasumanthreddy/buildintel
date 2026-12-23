from django.db import models
from core.models import OrgScopedModel, TimeStampedModel


class Equipment(OrgScopedModel):
    class Status(models.TextChoices):
        AVAILABLE = "available", "Available"
        IN_USE = "in_use", "In Use"
        MAINTENANCE = "maintenance", "Maintenance"
        RETIRED = "retired", "Retired"

    asset_code = models.CharField(max_length=50, db_index=True)
    name = models.CharField(max_length=180)
    category = models.CharField(max_length=100)  # Tower Crane, Excavator, Concrete Mixer, Loader, Dump Truck
    manufacturer = models.CharField(max_length=120, blank=True)
    model_number = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.AVAILABLE, db_index=True)
    daily_rental_rate = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    operating_cost_per_hour = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    utilization_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    total_hours_logged = models.DecimalField(max_digits=10, decimal_places=1, default=0)
    downtime_hours = models.DecimalField(max_digits=8, decimal_places=1, default=0)
    last_maintenance_date = models.DateField(null=True, blank=True)
    next_maintenance_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["name"]
        unique_together = [("organization", "asset_code")]

    @property
    def is_underutilized(self):
        return self.status == self.Status.IN_USE and float(self.utilization_percent) < 45.0


class EquipmentAssignment(TimeStampedModel):
    equipment = models.ForeignKey(Equipment, on_delete=models.CASCADE, related_name="assignments")
    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, related_name="equipment_assignments")
    assigned_from = models.DateField()
    assigned_until = models.DateField(null=True, blank=True)
    hours_used = models.DecimalField(max_digits=8, decimal_places=1, default=0)
    total_operating_cost = models.DecimalField(max_digits=14, decimal_places=2, default=0)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["-assigned_from"]

    def save(self, *args, **kwargs):
        from decimal import Decimal
        if not self.total_operating_cost and self.hours_used:
            self.total_operating_cost = Decimal(str(self.hours_used)) * Decimal(str(self.equipment.operating_cost_per_hour))
        super().save(*args, **kwargs)


class MaintenanceRecord(TimeStampedModel):
    class MaintenanceType(models.TextChoices):
        PREVENTIVE = "preventive", "Preventive"
        REPAIR = "repair", "Repair"
        INSPECTION = "inspection", "Inspection"

    equipment = models.ForeignKey(Equipment, on_delete=models.CASCADE, related_name="maintenance_records")
    maintenance_type = models.CharField(max_length=24, choices=MaintenanceType.choices, default=MaintenanceType.PREVENTIVE)
    scheduled_date = models.DateField()
    completed_date = models.DateField(null=True, blank=True)
    cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    downtime_hours = models.DecimalField(max_digits=6, decimal_places=1, default=0)
    technician = models.CharField(max_length=150, blank=True)
    description = models.TextField(blank=True)
    is_completed = models.BooleanField(default=False)

    class Meta:
        ordering = ["-scheduled_date"]
