from datetime import date, timedelta
from contractors.serializers import ContractorAgreementSerializer, ContractorPaymentSerializer, ContractorSerializer


def test_contractor_rating_and_rate_bounds():
    s = ContractorSerializer(data={
        "company_name": "Test Co", "contact_person": "A", "specialty": "MEP",
        "performance_rating": 6.0, "on_time_delivery_rate": 105.0,
    })
    assert not s.is_valid()
    assert "performance_rating" in s.errors
    assert "on_time_delivery_rate" in s.errors


def test_contractor_agreement_and_payment_validations():
    ag = ContractorAgreementSerializer(data={
        "contractor": 1, "project": 1, "contract_number": "C-1", "scope_of_work": "Steel",
        "estimated_value": -100, "start_date": date.today().isoformat(),
        "end_date": (date.today() - timedelta(days=3)).isoformat(),
    })
    assert not ag.is_valid() and "end_date" in ag.errors

    pay = ContractorPaymentSerializer(data={"agreement": 1, "amount": 0, "payment_date": date.today().isoformat()})
    assert not pay.is_valid() and "amount" in pay.errors
