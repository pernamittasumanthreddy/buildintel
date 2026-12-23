from rest_framework import serializers
from .models import ProjectDocument


class ProjectDocumentSerializer(serializers.ModelSerializer):
    project_name = serializers.CharField(source="project.name", read_only=True)
    category_display = serializers.CharField(source="get_category_display", read_only=True)
    uploaded_by_name = serializers.SerializerMethodField()
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = ProjectDocument
        fields = [
            "id", "project", "project_name", "title", "category", "category_display",
            "description", "file", "file_url", "original_filename", "file_size",
            "content_type", "uploaded_by", "uploaded_by_name", "created_at",
        ]
        read_only_fields = ["original_filename", "file_size", "content_type", "uploaded_by", "created_at"]

    def get_uploaded_by_name(self, obj):
        return obj.uploaded_by.full_name if obj.uploaded_by else "System"

    def get_file_url(self, obj):
        request = self.context.get("request")
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return obj.file.url if obj.file else ""
