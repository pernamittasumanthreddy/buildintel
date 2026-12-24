from datetime import date, timedelta
from scheduling.serializers import ProjectScheduleSerializer, ScheduleActivitySerializer


def test_schedule_baseline_rejects_inverted_dates():
    s = ProjectScheduleSerializer(data={
        "project": 1,
        "baseline_start": date.today().isoformat(),
        "baseline_end": (date.today() - timedelta(days=1)).isoformat(),
    })
    assert not s.is_valid()
    assert "baseline_end" in s.errors


def test_activity_rejects_invalid_dates_and_progress():
    s = ScheduleActivitySerializer(data={
        "schedule": 1,
        "name": "Excavation",
        "planned_start": date.today().isoformat(),
        "planned_end": (date.today() - timedelta(days=2)).isoformat(),
        "progress_percent": 120,
    })
    assert not s.is_valid()
    assert "planned_end" in s.errors
