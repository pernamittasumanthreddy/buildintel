from datetime import date, timedelta
import pytest
from equipment.models import Equipment
from equipment.serializers import EquipmentAssignmentSerializer, EquipmentSerializer, MaintenanceRecordSerializer
from organizations.models import Organization
from projects.models import Project


@pytest.fixture
def eq_env(db):
    org = Organization.objects.create(name="Eq Org", slug="eq-org")
    p = Project.objects.create(
        organization=org, code="E-1", name="Eq Tower", location="X",
        start_date=date.today(), expected_completion_date=date.today() + timedelta(days=90),
    )
    eq = Equipment.objects.create(organization=org, asset_code="EQ-T1", name="Loader", category="Loader")
    return {"project": p, "equipment": eq}


@pytest.mark.django_db
def test_equipment_rate_and_utilization_bounds():
    s = EquipmentSerializer(data={
        "asset_code": "EQ-9", "name": "Crane", "category": "Crane",
        "utilization_percent": 110, "daily_rental_rate": -10, "operating_cost_per_hour": -5,
    })
    assert not s.is_valid()
    assert "utilization_percent" in s.errors
    assert "daily_rental_rate" in s.errors
    assert "operating_cost_per_hour" in s.errors


def test_assignment_and_maintenance_validations(eq_env):
    a = EquipmentAssignmentSerializer(data={
        "equipment": eq_env["equipment"].id, "project": eq_env["project"].id,
        "assigned_from": date.today().isoformat(),
        "assigned_until": (date.today() - timedelta(days=1)).isoformat(),
        "hours_used": -3,
    })
    assert not a.is_valid() and "assigned_until" in a.errors

    m = MaintenanceRecordSerializer(data={
        "equipment": eq_env["equipment"].id, "scheduled_date": date.today().isoformat(), "cost": -50, "downtime_hours": -2,
    })
    assert not m.is_valid() and "cost" in m.errors and "downtime_hours" in m.errors
