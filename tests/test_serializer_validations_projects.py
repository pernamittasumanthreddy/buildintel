from datetime import date, timedelta
import pytest
from projects.serializers import ProjectMilestoneSerializer, ProjectSerializer, ProjectTaskSerializer


@pytest.mark.django_db
def test_project_serializer_rejects_inverted_dates_and_negative_budget():
    s = ProjectSerializer(data={
        "code": "P-1", "name": "Bad Dates", "location": "X",
        "start_date": date.today().isoformat(),
        "expected_completion_date": (date.today() - timedelta(days=5)).isoformat(),
        "estimated_budget": 1000, "area_sqft": 500,
    })
    assert not s.is_valid()
    assert "expected_completion_date" in s.errors

    s2 = ProjectSerializer(data={
        "code": "P-2", "name": "Neg Budget", "location": "X",
        "start_date": date.today().isoformat(),
        "expected_completion_date": (date.today() + timedelta(days=30)).isoformat(),
        "estimated_budget": -50, "area_sqft": 500,
    })
    assert not s2.is_valid()
    assert "estimated_budget" in s2.errors


@pytest.mark.django_db
def test_milestone_and_task_percentage_bounds():
    ms = ProjectMilestoneSerializer(data={"project": 1, "title": "M1", "due_date": date.today().isoformat(), "weight_percent": 150})
    assert not ms.is_valid() and "weight_percent" in ms.errors

    tk = ProjectTaskSerializer(data={"project": 1, "title": "T1", "completion_percent": -5})
    assert not tk.is_valid() and "completion_percent" in tk.errors
