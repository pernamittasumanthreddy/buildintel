from pathlib import Path
import pandas as pd
from django.conf import settings
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import RoleConstants, create_notification, get_org_queryset
from projects.models import Project
from .datasets.generator import validate_uploaded_dataset
from .models import DatasetUpload, MLModelVersion, Prediction
from .prediction.service import (
    clear_model_cache,
    predict_cost_overrun,
    predict_delay,
    predict_resources,
)
from .serializers import DatasetUploadSerializer, MLModelVersionSerializer, PredictionSerializer
from .training.trainer import train_all_models


class MLModelVersionViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = MLModelVersionSerializer
    queryset = MLModelVersion.objects.all()
    filterset_fields = ["model_type", "is_active"]

    @action(detail=False, methods=["post"])
    def retrain(self, request):
        if request.user.role not in (RoleConstants.SUPER_ADMIN, RoleConstants.PROJECT_MANAGER):
            return Response({"message": "Only administrators or project managers can retrain models."}, status=403)
        results = train_all_models(Path(settings.ML_DATASETS_DIR), Path(settings.ML_SAVED_MODELS_DIR))
        clear_model_cache()
        created = []
        for item in results:
            MLModelVersion.objects.filter(model_type=item["model_type"]).update(is_active=False)
            mv = MLModelVersion.objects.create(**item, is_active=True)
            created.append(mv)
        return Response(
            {
                "message": f"Successfully retrained {len(created)} local ML models.",
                "models": MLModelVersionSerializer(created, many=True).data,
            }
        )


class PredictionHistoryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PredictionSerializer
    filterset_fields = ["project", "model_type", "risk_level"]

    def get_queryset(self):
        return get_org_queryset(
            Prediction.objects.select_related("project", "model_version", "requested_by"),
            self.request.user,
        )


class PredictCostOverrunView(APIView):
    def post(self, request):
        project = None
        pid = request.data.get("project_id")
        if pid:
            project = get_org_queryset(Project.objects.all(), request.user).filter(id=pid).first()
        pred = predict_cost_overrun(request.data, request.user, project)
        if pred.risk_level in ("high", "critical") and project:
            create_notification(
                organization=request.user.organization,
                title=f"AI Cost Overrun Risk ({pred.risk_level.upper()}): {project.name}",
                message=pred.summary,
                notification_type="budget_overrun",
                severity="critical" if pred.risk_level == "critical" else "warning",
                project=project,
                link="/ai-predictions",
            )
        return Response(PredictionSerializer(pred).data, status=status.HTTP_201_CREATED)


class PredictDelayView(APIView):
    def post(self, request):
        project = None
        pid = request.data.get("project_id")
        if pid:
            project = get_org_queryset(Project.objects.all(), request.user).filter(id=pid).first()
        pred = predict_delay(request.data, request.user, project)
        if pred.risk_level in ("high", "critical") and project:
            create_notification(
                organization=request.user.organization,
                title=f"AI Delay Alert ({pred.risk_level.upper()}): {project.name}",
                message=pred.summary,
                notification_type="project_delay",
                severity="warning",
                project=project,
                link="/ai-predictions",
            )
        return Response(PredictionSerializer(pred).data, status=status.HTTP_201_CREATED)


class PredictResourcesView(APIView):
    def post(self, request):
        project = None
        pid = request.data.get("project_id")
        if pid:
            project = get_org_queryset(Project.objects.all(), request.user).filter(id=pid).first()
        pred = predict_resources(request.data, request.user, project)
        return Response(PredictionSerializer(pred).data, status=status.HTTP_201_CREATED)


class DatasetUploadViewSet(viewsets.ModelViewSet):
    serializer_class = DatasetUploadSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        return get_org_queryset(DatasetUpload.objects.select_related("uploaded_by"), self.request.user)

    def perform_create(self, serializer):
        f = self.request.FILES.get("file")
        model_type = serializer.validated_data["model_type"]
        try:
            df = pd.read_csv(f)
            report = validate_uploaded_dataset(df, model_type)
            f.seek(0)
        except Exception as exc:
            report = {"valid": False, "row_count": 0, "errors": [str(exc)]}
        serializer.save(
            organization=self.request.user.organization,
            uploaded_by=self.request.user,
            row_count=report.get("row_count", 0),
            is_valid=report.get("valid", False),
            validation_report=report,
        )
