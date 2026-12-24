from datetime import date, timedelta
from labour.serializers import AttendanceSerializer, LabourerSerializer, WageRecordSerializer


def test_labourer_rejects_negative_rates():
    s = LabourerSerializer(data={"employee_code": "W-9", "full_name": "Test", "category": "Mason", "daily_wage": -10, "hourly_rate": -2})
    assert not s.is_valid() and "daily_wage" in s.errors and "hourly_rate" in s.errors


def test_attendance_and_wage_bounds():
    a = AttendanceSerializer(data={"labourer": 1, "project": 1, "date": date.today().isoformat(), "hours_worked": 26, "overtime_hours": 18})
    assert not a.is_valid() and "hours_worked" in a.errors and "overtime_hours" in a.errors

    w = WageRecordSerializer(data={
        "labourer": 1, "project": 1,
        "period_start": date.today().isoformat(),
        "period_end": (date.today() - timedelta(days=5)).isoformat(),
        "deductions": -10,
    })
    assert not w.is_valid() and "period_end" in w.errors
