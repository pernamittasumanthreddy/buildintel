from django.contrib import admin
from accounts.models import User
from budgets.models import Budget, Expense, FinancialTransaction
from contractors.models import Contractor, ContractorAgreement, ContractorPayment
from documents.models import ProjectDocument
from equipment.models import Equipment, EquipmentAssignment, MaintenanceRecord
from inventory.models import InventoryTransaction, Material, Supplier
from labour.models import Attendance, Labourer, WageRecord
from ml_engine.models import DatasetUpload, MLModelVersion, Prediction
from notifications.models import Notification
from organizations.models import AuditLog, Organization, OrganizationSettings
from projects.models import ProgressUpdate, Project, ProjectHistory, ProjectMember, ProjectMilestone, ProjectTask, SiteIssue
from scheduling.models import ProjectSchedule, ScheduleActivity

EXPECTED_MODELS = [
    User, Organization, OrganizationSettings, AuditLog,
    Project, ProjectMember, ProjectMilestone, ProjectTask, ProgressUpdate, SiteIssue, ProjectHistory,
    Supplier, Material, InventoryTransaction,
    Labourer, Attendance, WageRecord,
    Equipment, EquipmentAssignment, MaintenanceRecord,
    Budget, Expense, FinancialTransaction,
    ProjectSchedule, ScheduleActivity,
    Contractor, ContractorAgreement, ContractorPayment,
    ProjectDocument, Notification,
    MLModelVersion, Prediction, DatasetUpload,
]


def test_all_domain_models_registered_in_django_admin():
    for model in EXPECTED_MODELS:
        assert model in admin.site._registry, f"{model.__name__} missing from Django admin"
