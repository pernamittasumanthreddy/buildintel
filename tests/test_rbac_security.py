"""
RBAC, authentication lifecycle, privilege-escalation, and multi-tenant isolation tests.
"""

import pytest
from rest_framework.test import APIClient

from accounts.models import Role, User
from organizations.models import Organization, OrganizationSettings


@pytest.fixture
def rbac_env(db):
    org_a = Organization.objects.create(name="Org Alpha", slug="org-alpha")
    org_b = Organization.objects.create(name="Org Beta", slug="org-beta")
    OrganizationSettings.objects.create(organization=org_a)
    OrganizationSettings.objects.create(organization=org_b)

    admin = User.objects.create_user("sa@alpha.io", "SafePass@123", first_name="SA", role=Role.SUPER_ADMIN, organization=org_a, is_staff=True, is_superuser=True)
    pm = User.objects.create_user("pm@alpha.io", "SafePass@123", first_name="PM", role=Role.PROJECT_MANAGER, organization=org_a)
    eng = User.objects.create_user("eng@alpha.io", "SafePass@123", first_name="EN", role=Role.SITE_ENGINEER, organization=org_a)
    inv = User.objects.create_user("inv@alpha.io", "SafePass@123", first_name="IN", role=Role.INVENTORY_MANAGER, organization=org_a)
    cont = User.objects.create_user("cont@alpha.io", "SafePass@123", first_name="CO", role=Role.CONTRACTOR, organization=org_a)
    other_pm = User.objects.create_user("pm@beta.io", "SafePass@123", first_name="OPM", role=Role.PROJECT_MANAGER, organization=org_b)
    return {"org_a": org_a, "org_b": org_b, "admin": admin, "pm": pm, "eng": eng, "inv": inv, "cont": cont, "other_pm": other_pm}


def authed(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.mark.django_db
def test_public_registration_blocks_super_admin_escalation(db):
    c = APIClient()
    res = c.post(
        "/api/v1/auth/register/",
        {
            "email": "attacker@example.com",
            "password": "StrongPassword@123",
            "first_name": "Try",
            "company_name": "TryCorp",
            "role": "super_admin",
        },
        format="json",
    )
    assert res.status_code == 201
    assert res.data["user"]["role"] == Role.PROJECT_MANAGER


@pytest.mark.django_db
def test_logout_blacklists_refresh_token(rbac_env):
    c = APIClient()
    login = c.post("/api/v1/auth/login/", {"email": "pm@alpha.io", "password": "SafePass@123"}, format="json")
    assert login.status_code == 200
    refresh = login.data["refresh"]
    access = login.data["access"]

    c.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
    out = c.post("/api/v1/auth/logout/", {"refresh": refresh}, format="json")
    assert out.status_code == 200

    # Reusing blacklisted refresh token must fail
    ref = APIClient().post("/api/v1/auth/refresh/", {"refresh": refresh}, format="json")
    assert ref.status_code == 401


@pytest.mark.django_db
def test_change_password_validates_old_password(rbac_env):
    c = authed(rbac_env["pm"])
    bad = c.post("/api/v1/auth/change-password/", {"old_password": "WrongPassword", "new_password": "NewSafePassword@9"}, format="json")
    assert bad.status_code == 400

    ok = c.post("/api/v1/auth/change-password/", {"old_password": "SafePass@123", "new_password": "NewSafePassword@9"}, format="json")
    assert ok.status_code == 200


@pytest.mark.django_db
def test_non_admin_cannot_create_organizations_or_users(rbac_env):
    for key in ("pm", "eng", "inv", "cont"):
        c = authed(rbac_env[key])
        assert c.post("/api/v1/organizations/", {"name": f"Rogue {key}"}, format="json").status_code == 403
        assert c.post("/api/v1/auth/users/", {"email": f"u_{key}@x.io", "first_name": "U", "role": "contractor"}, format="json").status_code == 403

    sa = authed(rbac_env["admin"])
    assert sa.post("/api/v1/organizations/", {"name": "Approved Infra LLC"}, format="json").status_code == 201


@pytest.mark.django_db
def test_roles_endpoint_exposes_all_five_roles(rbac_env):
    res = authed(rbac_env["admin"]).get("/api/v1/auth/roles/")
    assert res.status_code == 200
    role_values = {r["value"] for r in res.data}
    assert role_values == {"super_admin", "project_manager", "site_engineer", "inventory_manager", "contractor"}
    admin_perms = next(r["permissions"] for r in res.data if r["value"] == "super_admin")
    assert "retrain_models" in admin_perms
    assert "manage_organizations" in admin_perms


@pytest.mark.django_db
def test_non_admin_cannot_retrain_ml_models(rbac_env):
    for key in ("eng", "inv", "cont"):
        res = authed(rbac_env[key]).post("/api/v1/ml/models/retrain/")
        assert res.status_code == 403


@pytest.mark.django_db
def test_organization_list_scoped_to_tenant(rbac_env):
    pm_a = authed(rbac_env["pm"]).get("/api/v1/organizations/")
    assert pm_a.status_code == 200
    names_a = {o["name"] for o in pm_a.data["results"]}
    assert names_a == {"Org Alpha"}

    sa = authed(rbac_env["admin"]).get("/api/v1/organizations/")
    names_sa = {o["name"] for o in sa.data["results"]}
    assert {"Org Alpha", "Org Beta"}.issubset(names_sa)
