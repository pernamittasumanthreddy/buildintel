from django.contrib import admin
from .models import ProjectDocument


@admin.register(ProjectDocument)
class ProjectDocumentAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "project", "original_filename", "file_size", "uploaded_by", "created_at")
    list_filter = ("category", "organization")
    search_fields = ("title", "original_filename", "project__name")
