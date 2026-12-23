from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import InventoryTransactionViewSet, MaterialViewSet, SupplierViewSet

router = DefaultRouter()
router.register("suppliers", SupplierViewSet, basename="supplier")
router.register("materials", MaterialViewSet, basename="material")
router.register("transactions", InventoryTransactionViewSet, basename="inventory-transaction")

urlpatterns = [path("", include(router.urls))]
