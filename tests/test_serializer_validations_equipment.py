from datetime import date, timedelta
from equipment.serializers import EquipmentAssignmentSerializer, EquipmentSerializer, MaintenanceRecordSerializer


def test_equipment_rate_and_utilization_bounds():
    s = EquipmentSerializer(data={
        "asset_code": "EQ-9", "name": "Crane", "category": "Crane",
        "utilization_percent": 110, "daily_rental_rate": -10, "operating_cost_per_hour": -5,
    })
    assert not s.is_valid()
    assert "utilization_percent" in s.errors
    assert "daily_rental_rate" in s.errors
    assert "operating_cost_per_hour" in s.errors


def test_assignment_and_maintenance_validations():
    a = EquipmentAssignmentSerializer(data={
        "equipment": 1, "project": 1,
        "assigned_from": date.today().isoformat(),
        "assigned_until": (date.today() - timedelta(days=1)).isoformat(),
        "hours_used": -3,
    })
    assert not a.is_valid() and "assigned_until" in a.errors

    m = MaintenanceRecordSerializer(data={
        "equipment": 1, "scheduled_date": date.today().isoformat(), "cost": -50, "downtime_hours": -2,
    })
    assert not m.is_valid() and "cost" in m.errors and "downtime_hours" in m.errors
