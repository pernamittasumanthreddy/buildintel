from datetime import date, timedelta
import pytest
from budgets.serializers import BudgetSerializer, ExpenseSerializer, FinancialTransactionSerializer
from organizations.models import Organization
from projects.models import Project


@pytest.mark.django_db
def test_budget_rejects_negative_category_estimate():
    org = Organization.objects.create(name="Bud Org", slug="bud-org")
    p = Project.objects.create(
        organization=org, code="B-1", name="Bud Tower", location="X",
        start_date=date.today(), expected_completion_date=date.today() + timedelta(days=90),
    )
    s = BudgetSerializer(data={"project": p.id, "material_estimated": -100})
    assert not s.is_valid()
    assert "material_estimated" in s.errors


@pytest.mark.django_db
def test_expense_and_transaction_require_positive_amount():
    ex = ExpenseSerializer(data={"project": 1, "category": "material", "title": "X", "amount": 0, "expense_date": date.today().isoformat()})
    assert not ex.is_valid() and "amount" in ex.errors

    tx = FinancialTransactionSerializer(data={"project": 1, "amount": -25, "transaction_date": date.today().isoformat()})
    assert not tx.is_valid() and "amount" in tx.errors
