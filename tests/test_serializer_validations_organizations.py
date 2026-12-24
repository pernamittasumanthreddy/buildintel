import pytest
from organizations.serializers import OrganizationSerializer, OrganizationSettingsSerializer


@pytest.mark.django_db
def test_org_settings_bounds():
    s = OrganizationSettingsSerializer(data={
        "fiscal_year_start_month": 13,
        "budget_overrun_threshold_percent": 150,
        "default_contingency_percent": 75,
    })
    assert not s.is_valid()
    assert "fiscal_year_start_month" in s.errors
    assert "budget_overrun_threshold_percent" in s.errors
    assert "default_contingency_percent" in s.errors


@pytest.mark.django_db
def test_org_currency_validation_and_normalization():
    bad = OrganizationSerializer(data={"name": "BadOrg", "currency": "US1"})
    assert not bad.is_valid() and "currency" in bad.errors

    ok = OrganizationSerializer(data={"name": "GoodOrg", "currency": "usd"})
    assert ok.is_valid(), ok.errors
    assert ok.validated_data["currency"] == "USD"
