from django.db import models
from core.models import OrgScopedModel, TimeStampedModel


class Labourer(OrgScopedModel):
    class SkillLevel(models.TextChoices):
        UNSKILLED = "unskilled", "Unskilled"
        SEMI_SKILLED = "semi_skilled", "Semi-Skilled"
        SKILLED = "skilled", "Skilled"
        MASTER = "master", "Master / Foreman"

    class Availability(models.TextChoices):
        AVAILABLE = "available", "Available"
        ASSIGNED = "assigned", "Assigned"
        ON_LEAVE = "on_leave", "On Leave"
        INACTIVE = "inactive", "Inactive"

    employee_code = models.CharField(max_length=40, db_index=True)
    full_name = models.CharField(max_length=180)
    category = models.CharField(max_length=100)  # Mason, Carpenter, Electrician, Plumber, Welder, Helper, Crane Operator
    skill_level = models.CharField(max_length=24, choices=SkillLevel.choices, default=SkillLevel.SKILLED)
    phone = models.CharField(max_length=40, blank=True)
    daily_wage = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    hourly_rate = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    availability = models.CharField(max_length=24, choices=Availability.choices, default=Availability.AVAILABLE)
    current_project = models.ForeignKey(
        "projects.Project", on_delete=models.SET_NULL, null=True, blank=True, related_name="assigned_labourers"
    )
    joined_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["full_name"]
        unique_together = [("organization", "employee_code")]

    def save(self, *args, **kwargs):
        if not self.hourly_rate and self.daily_wage:
            self.hourly_rate = self.daily_wage / 8
        super().save(*args, **kwargs)


class Attendance(TimeStampedModel):
    class Status(models.TextChoices):
        PRESENT = "present", "Present"
        HALF_DAY = "half_day", "Half Day"
        ABSENT = "absent", "Absent"
        OVERTIME = "overtime", "Overtime"

    labourer = models.ForeignKey(Labourer, on_delete=models.CASCADE, related_name="attendances")
    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, related_name="attendances")
    date = models.DateField(db_index=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PRESENT)
    hours_worked = models.DecimalField(max_digits=5, decimal_places=2, default=8.0)
    overtime_hours = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    notes = models.CharField(max_length=255, blank=True)

    class Meta:
        ordering = ["-date"]
        unique_together = [("labourer", "date")]


class WageRecord(TimeStampedModel):
    class PaymentStatus(models.TextChoices):
        PENDING = "pending", "Pending"
        PAID = "paid", "Paid"

    labourer = models.ForeignKey(Labourer, on_delete=models.CASCADE, related_name="wage_records")
    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, related_name="wage_records")
    period_start = models.DateField()
    period_end = models.DateField()
    days_worked = models.DecimalField(max_digits=5, decimal_places=1, default=0)
    total_hours = models.DecimalField(max_digits=7, decimal_places=2, default=0)
    overtime_hours = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    gross_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    deductions = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    net_amount = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    payment_status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)
    paid_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["-period_end"]

    def save(self, *args, **kwargs):
        from decimal import Decimal
        if not self.gross_amount:
            rate = Decimal(str(self.labourer.hourly_rate))
            base = Decimal(str(self.total_hours)) * rate
            ot = Decimal(str(self.overtime_hours)) * rate * Decimal("1.5")
            self.gross_amount = round(base + ot, 2)
        self.net_amount = max(Decimal(str(self.gross_amount)) - Decimal(str(self.deductions)), Decimal("0"))
        super().save(*args, **kwargs)
