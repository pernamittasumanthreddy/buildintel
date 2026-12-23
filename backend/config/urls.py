from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from core.views import health_check

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/v1/auth/", include("accounts.urls")),
    path("api/v1/organizations/", include("organizations.urls")),
    path("api/v1/projects/", include("projects.urls")),
    path("api/v1/inventory/", include("inventory.urls")),
    path("api/v1/labour/", include("labour.urls")),
    path("api/v1/equipment/", include("equipment.urls")),
    path("api/v1/budgets/", include("budgets.urls")),
    path("api/v1/scheduling/", include("scheduling.urls")),
    path("api/v1/contractors/", include("contractors.urls")),
    path("api/v1/documents/", include("documents.urls")),
    path("api/v1/notifications/", include("notifications.urls")),
    path("api/v1/analytics/", include("analytics.urls")),
    path("api/v1/ml/", include("ml_engine.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
