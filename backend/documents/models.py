import os
from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from core.models import OrgScopedModel

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp", ".docx", ".xlsx", ".csv", ".txt", ".dwg", ".zip"}


def validate_document_file(value):
    ext = os.path.splitext(value.name)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValidationError(f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_EXTENSIONS))}")
    max_bytes = getattr(settings, "MAX_UPLOAD_SIZE_MB", 25) * 1024 * 1024
    if value.size > max_bytes:
        raise ValidationError(f"File exceeds maximum size of {settings.MAX_UPLOAD_SIZE_MB} MB.")


class ProjectDocument(OrgScopedModel):
    class Category(models.TextChoices):
        CONTRACT = "contract", "Contract"
        INVOICE = "invoice", "Invoice"
        PURCHASE_RECORD = "purchase_record", "Purchase Record"
        ENGINEERING = "engineering", "Engineering Drawing"
        PHOTO = "photo", "Site Photograph"
        REPORT = "report", "Report"
        OTHER = "other", "Other"

    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, related_name="documents")
    title = models.CharField(max_length=220)
    category = models.CharField(max_length=32, choices=Category.choices, default=Category.OTHER, db_index=True)
    description = models.TextField(blank=True)
    file = models.FileField(upload_to="project_documents/%Y/%m/", validators=[validate_document_file])
    original_filename = models.CharField(max_length=255, blank=True)
    file_size = models.PositiveBigIntegerField(default=0)
    content_type = models.CharField(max_length=120, blank=True)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if self.file:
            if not self.original_filename:
                self.original_filename = os.path.basename(self.file.name)
            try:
                self.file_size = self.file.size
            except Exception:
                pass
        super().save(*args, **kwargs)
