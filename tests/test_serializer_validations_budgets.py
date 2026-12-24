from datetime import date
from budgets.serializers import BudgetSerializer, ExpenseSerializer, FinancialTransactionSerializer


def test_budget_rejects_negative_category_estimate():
    s = BudgetSerializer(data={"project": 1, "material_estimated": -100})
    assert not s.is_valid()
    assert "material_estimated" in s.errors


def test_expense_and_transaction_require_positive_amount():
    ex = ExpenseSerializer(data={"project": 1, "category": "material", "title": "X", "amount": 0, "expense_date": date.today().isoformat()})
    assert not ex.is_valid() and "amount" in ex.errors

    tx = FinancialTransactionSerializer(data={"project": 1, "amount": -25, "transaction_date": date.today().isoformat()})
    assert not tx.is_valid() and "amount" in tx.errors
