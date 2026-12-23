from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import BudgetViewSet, ExpenseViewSet, FinancialTransactionViewSet

router = DefaultRouter()
router.register("estimates", BudgetViewSet, basename="budget")
router.register("expenses", ExpenseViewSet, basename="expense")
router.register("transactions", FinancialTransactionViewSet, basename="financial-transaction")

urlpatterns = [path("", include(router.urls))]
