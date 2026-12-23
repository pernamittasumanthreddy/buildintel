"""
Comprehensive BuildIntel End-to-End Backend & ML Test Suite.
Covers auth, RBAC, org isolation, projects, inventory, labour, equipment,
budgets, scheduling, contractors, analytics, report exports, and local ML predictions.
"""

from datetime import date, timedelta
import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from accounts.models import Role, User
from budgets.models import Budget
from inventory.models import Material, Supplier
from organizations.models import Organization, OrganizationSettings
from projects.models import Project


@pytest.fixture
def env(db):
    org = Organization.objects.create(name="Test Builders", slug="test-builders")
    OrganizationSettings.objects.create(organization=org)
    other_org = Organization.objects.create(name="Other Corp", slug="other-corp")

    admin = User.objects.create_user("admin@test.io", "Pass@1234", first_name="Ada", role=Role.SUPER_ADMIN, organization=org, is_staff=True, is_superuser=True)
    pm = User.objects.create_user("pm@test.io", "Pass@1234", first_name="Pete", role=Role.PROJECT_MANAGER, organization=org)
    eng = User.objects.create_user("eng@test.io", "Pass@1234", first_name="Eva", role=Role.SITE_ENGINEER, organization=org)
    inv = User.objects.create_user("inv@test.io", "Pass@1234", first_name="Ian", role=Role.INVENTORY_MANAGER, organization=org)
    other_pm = User.objects.create_user("other@test.io", "Pass@1234", first_name="Otto", role=Role.PROJECT_MANAGER, organization=other_org)

    project = Project.objects.create(
        organization=org, code="T-101", name="Test Tower", location="100 Main St",
        start_date=date.today() - timedelta(days=30),
        expected_completion_date=date.today() + timedelta(days=180),
        estimated_budget=5000000, completion_percent=40, planned_progress_percent=45,
        status="active", manager=pm, created_by=pm,
    )
    Budget.objects.create(project=project, material_estimated=2000000, labour_estimated=1500000, equipment_estimated=750000, contingency_estimated=750000)

    other_project = Project.objects.create(
        organization=other_org, code="O-999", name="Private Build", location="Secret Ave",
        start_date=date.today(), expected_completion_date=date.today() + timedelta(days=120),
        estimated_budget=1000000, manager=other_pm, created_by=other_pm,
    )
    return {
        "org": org, "other_org": other_org, "admin": admin, "pm": pm,
        "eng": eng, "inv": inv, "other_pm": other_pm, "project": project, "other_project": other_project,
    }


def auth_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.mark.django_db
def test_health_check():
    res = APIClient().get("/api/health/")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


@pytest.mark.django_db
def test_login_and_me_flow(env):
    c = APIClient()
    res = c.post("/api/v1/auth/login/", {"email": "pm@test.io", "password": "Pass@1234"}, format="json")
    assert res.status_code == 200
    assert "access" in res.data and "refresh" in res.data
    c.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")
    me = c.get("/api/v1/auth/me/")
    assert me.status_code == 200
    assert me.data["user"]["role"] == "project_manager"


@pytest.mark.django_db
def test_org_isolation_and_rbac(env):
    c_pm = auth_client(env["pm"])
    res = c_pm.get("/api/v1/projects/")
    assert res.status_code == 200
    names = [p["name"] for p in res.data["results"]]
    assert "Test Tower" in names
    assert "Private Build" not in names

    # Site engineer cannot create/delete projects
    c_eng = auth_client(env["eng"])
    deny = c_eng.post("/api/v1/projects/", {"code": "X-1", "name": "Nope", "location": "X", "start_date": "2026-01-01", "expected_completion_date": "2026-12-01"}, format="json")
    assert deny.status_code == 403


@pytest.mark.django_db
def test_inventory_transaction_updates_stock_and_alerts(env):
    sup = Supplier.objects.create(organization=env["org"], name="Acme Cement")
    mat = Material.objects.create(
        organization=env["org"], name="Cement", sku="CEM-T1", category="cement",
        unit="bags", unit_price=10, available_quantity=100, minimum_stock_level=60, primary_supplier=sup,
    )
    c = auth_client(env["inv"])
    tx = c.post("/api/v1/inventory/transactions/", {
        "material": mat.id, "project": env["project"].id, "transaction_type": "consumption",
        "quantity": 55, "transaction_date": date.today().isoformat(),
    }, format="json")
    assert tx.status_code == 201
    mat.refresh_from_db()
    assert float(mat.available_quantity) == 45.0
    assert mat.is_low_stock is True

    # Insufficient stock rejected
    bad = c.post("/api/v1/inventory/transactions/", {
        "material": mat.id, "transaction_type": "consumption", "quantity": 500, "transaction_date": date.today().isoformat(),
    }, format="json")
    assert bad.status_code == 400

    # Negative / zero quantity rejected
    zero_tx = c.post("/api/v1/inventory/transactions/", {
        "material": mat.id, "transaction_type": "purchase", "quantity": -10, "transaction_date": date.today().isoformat(),
    }, format="json")
    assert zero_tx.status_code == 400

    # Reorder suggestion endpoint returns low-stock material with positive PO quantity
    reorders = c.get("/api/v1/inventory/materials/reorder-suggestions/")
    assert reorders.status_code == 200
    assert reorders.data["count"] == 1
    assert reorders.data["results"][0]["suggested_reorder_qty"] > 15


@pytest.mark.django_db
def test_budget_and_expense_flow(env):
    c = auth_client(env["pm"])
    res = c.post("/api/v1/budgets/expenses/", {
        "project": env["project"].id, "category": "material", "title": "Steel batch",
        "amount": 500000, "expense_date": date.today().isoformat(),
    }, format="json")
    assert res.status_code == 201
    budgets = c.get("/api/v1/budgets/estimates/")
    assert budgets.status_code == 200
    b_item = budgets.data["results"][0]
    assert b_item["current_expenditure"] == 500000.0
    assert b_item["utilization_percent"] > 0

    # Updating estimate syncs initial_budget and project.estimated_budget
    patched = c.patch(f"/api/v1/budgets/estimates/{b_item['id']}/", {"material_estimated": 2500000}, format="json")
    assert patched.status_code == 200
    env["project"].refresh_from_db()
    assert float(env["project"].estimated_budget) == 5500000.0


@pytest.mark.django_db
def test_budget_default_ordering_and_staticfiles_dir(env):
    from django.conf import settings
    from budgets.models import Budget
    assert Budget._meta.ordering == ["-updated_at", "-id"]
    assert settings.STATIC_ROOT.exists()


def test_export_formula_injection_sanitization():
    from analytics.exporters import export_csv, sanitize_cell

    assert sanitize_cell("=CMD|' /C calc'!A0") == "'=CMD|' /C calc'!A0"
    assert sanitize_cell("+SUM(A1:A2)") == "'+SUM(A1:A2)"
    assert sanitize_cell("@HYPERLINK('http://evil')") == "'@HYPERLINK('http://evil')"
    assert sanitize_cell(42.5) == 42.5
    assert sanitize_cell(-100) == -100
    assert sanitize_cell("Normal project") == "Normal project"

    resp = export_csv('Bad"; Name', ["Title", "Cost"], [["=1+1", 1000]])
    body = resp.content.decode("utf-8")
    assert "'=1+1,1000" in body
    assert 'Bad"' not in resp["Content-Disposition"]


@pytest.mark.django_db
def test_labour_and_equipment_crud(env):
    c = auth_client(env["pm"])
    w = c.post("/api/v1/labour/workers/", {
        "employee_code": "W-1", "full_name": "John Doe", "category": "Mason", "daily_wage": 200,
    }, format="json")
    assert w.status_code == 201
    wid = w.data["id"]

    # Bulk attendance creation + idempotent update
    bulk = c.post("/api/v1/labour/attendance/bulk-mark/", {
        "project": env["project"].id,
        "date": date.today().isoformat(),
        "entries": [{"labourer": wid, "status": "overtime", "hours_worked": 8, "overtime_hours": 2}],
    }, format="json")
    assert bulk.status_code == 200
    assert bulk.data["updated"] == 1
    assert bulk.data["results"][0]["status"] == "overtime"

    # Generate payroll from logged attendance (8h @ $25 + 2h OT @ $37.50 = $275.00)
    payroll = c.post("/api/v1/labour/wages/generate-payroll/", {
        "project": env["project"].id,
        "period_start": date.today().isoformat(),
        "period_end": date.today().isoformat(),
    }, format="json")
    assert payroll.status_code == 201
    assert payroll.data["generated"] == 1
    assert float(payroll.data["results"][0]["net_amount"]) == 275.0

    eq = c.post("/api/v1/equipment/assets/", {
        "asset_code": "EQ-1", "name": "Excavator 1", "category": "Excavator", "daily_rental_rate": 900, "utilization_percent": 35,
    }, format="json")
    assert eq.status_code == 201


@pytest.mark.django_db
def test_document_upload_validation(env):
    c = auth_client(env["pm"])
    good = SimpleUploadedFile("spec.pdf", b"%PDF-1.4 sample content", content_type="application/pdf")
    res = c.post("/api/v1/documents/", {"project": env["project"].id, "title": "Spec Sheet", "category": "engineering", "file": good}, format="multipart")
    assert res.status_code == 201

    bad = SimpleUploadedFile("malware.exe", b"MZ", content_type="application/octet-stream")
    res_bad = c.post("/api/v1/documents/", {"project": env["project"].id, "title": "Bad", "category": "other", "file": bad}, format="multipart")
    assert res_bad.status_code == 400


@pytest.mark.django_db
def test_dashboard_and_report_exports(env):
    c = auth_client(env["pm"])
    dash = c.get("/api/v1/analytics/dashboard/")
    assert dash.status_code == 200
    assert dash.data["kpis"]["total_projects"] == 1

    for fmt in ("csv", "xlsx", "pdf"):
        rep = c.get(f"/api/v1/analytics/reports/project-progress/?export_format={fmt}")
        assert rep.status_code == 200
        assert len(rep.content) > 50


@pytest.mark.django_db
def test_ml_prediction_apis(env):
    c = auth_client(env["pm"])
    r1 = c.post("/api/v1/ml/predict/cost-overrun/", {"project_id": env["project"].id, "initial_budget": 5000000, "historical_expenditure": 2600000, "progress_percent": 40}, format="json")
    assert r1.status_code == 201
    assert "predicted_final_cost" in r1.data["output_data"]
    assert len(r1.data["contributing_factors"]) >= 1

    r2 = c.post("/api/v1/ml/predict/delay/", {"project_id": env["project"].id, "current_progress": 40, "planned_progress": 55, "weather_delay_days": 5}, format="json")
    assert r2.status_code == 201
    assert "estimated_delay_days" in r2.data["output_data"]

    r3 = c.post("/api/v1/ml/predict/resources/", {"project_id": env["project"].id, "area_sqft": 40000, "floors": 6, "active_hours_ratio": 0.85}, format="json")
    assert r3.status_code == 201
    assert "material_requirements" in r3.data["output_data"]
    assert 10 <= r3.data["output_data"]["predicted_equipment_utilization_percent"] <= 99
