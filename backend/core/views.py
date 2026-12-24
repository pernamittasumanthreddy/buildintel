from pathlib import Path
from django.conf import settings
from django.db import connection
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

EXPECTED_MODELS = (
    "cost_overrun",
    "delay",
    "material_demand",
    "labour_requirement",
    "equipment_utilization",
)


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
        db_ok = True
    except Exception:
        db_ok = False

    saved_dir = Path(settings.ML_SAVED_MODELS_DIR)
    present = [m for m in EXPECTED_MODELS if (saved_dir / f"{m}.joblib").exists()]
    ml_ready = len(present) == len(EXPECTED_MODELS)

    response = Response(
        {
            "status": "ok" if db_ok else "degraded",
            "service": "BuildIntel API",
            "version": "1.0.0",
            "database": "connected" if db_ok else "unavailable",
            "ml_models_ready": ml_ready,
            "ml_models_present": len(present),
            "ml_models_expected": len(EXPECTED_MODELS),
        }
    )
    response["X-API-Version"] = "1.0.0"
    return response
