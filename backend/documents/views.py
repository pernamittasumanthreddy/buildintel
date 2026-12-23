from django.http import FileResponse
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser

from core.permissions import get_org_queryset, log_audit
from .models import ProjectDocument
from .serializers import ProjectDocumentSerializer


class ProjectDocumentViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectDocumentSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    filterset_fields = ["project", "category"]
    search_fields = ["title", "description", "original_filename"]

    def get_queryset(self):
        return get_org_queryset(
            ProjectDocument.objects.select_related("project", "uploaded_by"),
            self.request.user,
        )

    def perform_create(self, serializer):
        uploaded_file = self.request.FILES.get("file")
        ctype = uploaded_file.content_type if uploaded_file else ""
        doc = serializer.save(
            organization=self.request.user.organization,
            uploaded_by=self.request.user,
            content_type=ctype,
        )
        log_audit(self.request.user, "upload", "ProjectDocument", doc.id, f"Uploaded {doc.title}", request=self.request)

    def perform_destroy(self, instance):
        instance.soft_delete()

    @action(detail=True, methods=["get"])
    def download(self, request, pk=None):
        doc = self.get_object()
        return FileResponse(
            doc.file.open("rb"),
            as_attachment=True,
            filename=doc.original_filename or "document",
        )
