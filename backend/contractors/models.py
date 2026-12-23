from django.db import models
from django.db.models import Sum
from core.models import OrgScopedModel, TimeStampedModel


class Contractor(OrgScopedModel):
    company_name = models.CharField(max_length=200)
    contact_person = models.CharField(max_length=150)
    specialty = models.CharField(max_length=150)  # Structural, Electrical, MEP, Excavation, Finishing
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=40, blank=True)
    license_number = models.CharField(max_length=100, blank=True)
    address = models.TextField(blank=True)
    performance_rating = models.DecimalField(max_digits=3, decimal_places=1, default=4.5)
    on_time_delivery_rate = models.DecimalField(max_digits=5, decimal_places=1, default=92.0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["company_name"]

    def __str__(self):
        return self.company_name


class ContractorAgreement(TimeStampedModel):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        ACTIVE = "active", "Active"
        COMPLETED = "completed", "Completed"
        TERMINATED = "terminated", "Terminated"

    contractor = models.ForeignKey(Contractor, on_delete=models.CASCADE, related_name="agreements")
    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, related_name="contractor_agreements")
    contract_number = models.CharField(max_length=80)
    scope_of_work = models.TextField()
    estimated_value = models.DecimalField(max_digits=14, decimal_places=2)
    start_date = models.DateField()
    end_date = models.DateField()
    work_completion_percent = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    status = models.CharField(max_length=24, choices=Status.choices, default=Status.ACTIVE)

    class Meta:
        ordering = ["-start_date"]

    @property
    def total_paid(self):
        return float(self.payments.aggregate(t=Sum("amount"))["t"] or 0)

    @property
    def variance(self):
        return round(self.total_paid - float(self.estimated_value), 2)


class ContractorPayment(TimeStampedModel):
    agreement = models.ForeignKey(ContractorAgreement, on_delete=models.CASCADE, related_name="payments")
    amount = models.DecimalField(max_digits=14, decimal_places=2)
    payment_date = models.DateField()
    reference = models.CharField(max_length=100, blank=True)
    milestone_note = models.CharField(max_length=220, blank=True)

    class Meta:
        ordering = ["-payment_date"]
