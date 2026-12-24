"""
Integration tests for the health endpoint (ML readiness + API version header)
and all 8 construction intelligence report exports across CSV, Excel, and PDF.
"""

from datetime import date, timedelta
import pytest
from rest_framework.test import APIClient

from accounts.models import Role, User
from budgets.models import Budget
from organizations.models import Organization, OrganizationSettings
from projects.models import Project

ALL_REPORTS = [
    "project-progress",
    "budget",
    "cost-overrun",
    "material-consumption",
    "labour-attendance",
    "equipment-utilization",
    "contractor-performance",
    "project-completion",
]


@pytest.fixture
def report_client(db):
    org = Organization.objects.create(name="Report Builders", slug="report-builders")
    OrganizationSettings.objects.create(organization=org)
    pm = User.objects.create_user("pm@report.io", "Pass@1234", first_name="Pat", role=Role.PROJECT_MANAGER, organization=org)
    p = Project.objects.create(
        organization=org, code="R-101", name="Report Tower", location="1 Main St",
        start_date=date.today() - timedelta(days=30),
        expected_completion_date=date.today() + timedelta(days=120),
        estimated_budget=2000000, completion_percent=35, planned_progress_percent=40,
        status="active", manager=pm, created_by=pm,
    )
    Budget.objects.create(project=p, material_estimated=1000000, labour_estimated=1000000)
    client = APIClient()
    client.force_authenticate(user=pm)
    return client


@pytest.mark.django_db
def test_health_endpoint_reports_ml_readiness_and_version_header():
    res = APIClient().get("/api/health/")
    assert res.status_code == 200
    assert res["X-API-Version"] == "1.0.0"
    data = res.json()
    assert data["status"] == "ok"
    assert data["ml_models_expected"] == 5
    assert isinstance(data["ml_models_ready"], bool)
    assert isinstance(data["ml_models_present"], int)


@pytest.mark.django_db
@pytest.mark.parametrize("report_type", ALL_REPORTS)
def test_all_eight_reports_export_csv_and_xlsx_and_pdf(report_client, report_type):
    for fmt in ("csv", "xlsx", "pdf"):
        res = report_client.get(f"/api/v1/analytics/reports/{report_type}/?export_format={fmt}")
        assert res.status_code == 200, f"{report_type} ({fmt}) returned {res.status_code}"
        assert len(res.content) > 20
        assert "attachment" in res["Content-Disposition"]


@pytest.mark.django_db
def test_unknown_report_type_returns_400(report_client):
    res = report_client.get("/api/v1/analytics/reports/does-not-exist/?export_format=csv")
    assert res.status_code == 400
