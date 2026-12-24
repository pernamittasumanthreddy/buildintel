from datetime import date, timedelta
import pytest
from organizations.models import Organization
from projects.models import Project
from scheduling.models import ProjectSchedule
from scheduling.serializers import ProjectScheduleSerializer, ScheduleActivitySerializer


@pytest.fixture
def sched_env(db):
    org = Organization.objects.create(name="Sched Org", slug="sched-org")
    p = Project.objects.create(
        organization=org, code="S-1", name="Sched Tower", location="X",
        start_date=date.today(), expected_completion_date=date.today() + timedelta(days=90),
    )
    sched = ProjectSchedule.objects.create(project=p, baseline_start=date.today(), baseline_end=date.today() + timedelta(days=90))
    return {"project": p, "schedule": sched}


def test_schedule_baseline_rejects_inverted_dates(sched_env):
    p2 = Project.objects.create(
        organization=sched_env["project"].organization, code="S-2", name="Sched Tower 2", location="X",
        start_date=date.today(), expected_completion_date=date.today() + timedelta(days=90),
    )
    s = ProjectScheduleSerializer(data={
        "project": p2.id,
        "baseline_start": date.today().isoformat(),
        "baseline_end": (date.today() - timedelta(days=1)).isoformat(),
    })
    assert not s.is_valid()
    assert "baseline_end" in s.errors


def test_activity_rejects_invalid_dates_and_progress(sched_env):
    s = ScheduleActivitySerializer(data={
        "schedule": sched_env["schedule"].id,
        "name": "Excavation",
        "planned_start": date.today().isoformat(),
        "planned_end": (date.today() - timedelta(days=2)).isoformat(),
        "progress_percent": 120,
    })
    assert not s.is_valid()
    assert "planned_end" in s.errors
