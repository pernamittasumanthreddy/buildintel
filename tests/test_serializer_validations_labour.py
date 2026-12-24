from datetime import date, timedelta
import pytest
from labour.models import Labourer
from labour.serializers import AttendanceSerializer, LabourerSerializer, WageRecordSerializer
from organizations.models import Organization
from projects.models import Project


@pytest.mark.django_db
def test_labourer_rejects_negative_rates():
    s = LabourerSerializer(data={"employee_code": "W-9", "full_name": "Test", "category": "Mason", "daily_wage": -10, "hourly_rate": -2})
    assert not s.is_valid() and "daily_wage" in s.errors and "hourly_rate" in s.errors


@pytest.mark.django_db
def test_attendance_and_wage_bounds():
    org = Organization.objects.create(name="Lab Org", slug="lab-org")
    p = Project.objects.create(
        organization=org, code="L-1", name="Lab Tower", location="X",
        start_date=date.today(), expected_completion_date=date.today() + timedelta(days=90),
    )
    w_obj = Labourer.objects.create(organization=org, employee_code="W-10", full_name="Worker", category="Mason", daily_wage=200)

    a = AttendanceSerializer(data={"labourer": w_obj.id, "project": p.id, "date": date.today().isoformat(), "hours_worked": 26, "overtime_hours": 18})
    assert not a.is_valid() and "hours_worked" in a.errors and "overtime_hours" in a.errors

    w = WageRecordSerializer(data={
        "labourer": w_obj.id, "project": p.id,
        "period_start": date.today().isoformat(),
        "period_end": (date.today() - timedelta(days=5)).isoformat(),
        "deductions": -10,
    })
    assert not w.is_valid() and "period_end" in w.errors
