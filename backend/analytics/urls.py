from django.urls import path
from .views import DashboardView, FinancialAnalyticsView, ReportExportView

urlpatterns = [
    path("dashboard/", DashboardView.as_view(), name="analytics-dashboard"),
    path("financial/", FinancialAnalyticsView.as_view(), name="analytics-financial"),
    path("reports/<str:report_type>/", ReportExportView.as_view(), name="report-export"),
]
