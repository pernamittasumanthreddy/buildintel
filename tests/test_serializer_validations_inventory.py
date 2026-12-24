from inventory.serializers import MaterialSerializer, SupplierSerializer


def test_supplier_rating_bounds():
    s = SupplierSerializer(data={"name": "Sup", "rating": 5.5})
    assert not s.is_valid() and "rating" in s.errors


def test_material_non_negative_constraints():
    m = MaterialSerializer(data={
        "name": "Sand", "sku": "S-1", "unit_price": -1, "available_quantity": -5, "minimum_stock_level": -2,
    })
    assert not m.is_valid()
    assert "unit_price" in m.errors
    assert "available_quantity" in m.errors
    assert "minimum_stock_level" in m.errors
