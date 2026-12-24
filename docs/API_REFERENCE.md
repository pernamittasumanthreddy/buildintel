# BuildIntel REST API Reference

Base URL: `/api/v1/` (Interactive OpenAPI docs at `/api/docs/`, schema at `/api/schema/`).
Authentication: `Authorization: Bearer <access_token>` (JWT).

## Health
- `GET /api/health/` — Database connectivity, `ml_models_ready`, `X-API-Version` header

## Authentication & Users (`/api/v1/auth/`)
- `POST register/` — Register organization & account (blocks `super_admin` escalation)
- `POST login/` — Obtain JWT access & refresh pair
- `POST refresh/` — Rotate refresh token
- `POST logout/` — Blacklist refresh token
- `GET / PATCH me/` — View or update current profile (including `avatar_color`)
- `POST change-password/` — Update password after validating current password
- `GET roles/` — List all 5 roles and permission keys
- `GET / POST / PATCH / DELETE users/` — User directory & admin CRUD (`toggle-active/`)

## Organizations (`/api/v1/organizations/`)
- `GET / POST / PATCH / DELETE /` — Tenant organizations (Super Admin create/delete)
- `GET / PATCH /:id/settings/` — Overrun threshold %, delay warning days, contingency %, low-stock & auto-ML toggles
- `GET audit-logs/` — Organization-scoped audit trail

## Projects & Field Tracking (`/api/v1/projects/`)
- `GET / POST / PATCH / DELETE /` — Projects (`POST /:id/archive/`, `POST /:id/assign-member/`)
- `GET / POST / PATCH / DELETE milestones/` — Project milestones
- `GET / POST / PATCH / DELETE tasks/` — Project tasks with assignee & status
- `GET / POST progress-updates/` — Daily progress logs with multipart site photo upload
- `GET / POST / PATCH issues/` — Site safety/logistics issues

## Inventory (`/api/v1/inventory/`)
- `GET / POST / PATCH / DELETE suppliers/` — Material suppliers
- `GET / POST / PATCH / DELETE materials/` — Stock catalog (`summary/`, `low-stock/`, `reorder-suggestions/`)
- `GET / POST transactions/` — Atomic purchase, consumption, return, adjustment ledger (positive qty enforced)

## Labour (`/api/v1/labour/`)
- `GET / POST / PATCH / DELETE workers/` — Workforce roster (`summary/`)
- `GET / POST attendance/` — Daily attendance (`POST attendance/bulk-mark/`)
- `GET / POST wages/` — Wage records (`POST wages/generate-payroll/`, `POST wages/:id/mark-paid/`)

## Equipment (`/api/v1/equipment/`)
- `GET / POST / PATCH / DELETE assets/` — Fleet registry (`summary/`)
- `GET / POST assignments/` — Project assignments
- `GET / POST / PATCH maintenance/` — Preventive/repair service schedules

## Budgets & Expenses (`/api/v1/budgets/`)
- `GET / POST / PATCH estimates/` — 7-category project budgets synced to `project.estimated_budget`
- `GET / POST / PATCH expenses/` — Expense ledger with approval status & financial ledger sync
- `GET / POST transactions/` — Cash inflow/outflow ledger

## Scheduling (`/api/v1/scheduling/`)
- `GET / POST schedules/` — Project baseline schedules
- `GET / POST / PATCH activities/` — Dependency-linked Gantt tasks (`POST activities/:id/reschedule/`)

## Contractors (`/api/v1/contractors/`)
- `GET / POST profiles/` — Contractor profiles & ratings
- `GET / POST agreements/` — Active contracts & variance
- `GET / POST payments/` — Contractor payment ledger

## Documents (`/api/v1/documents/`)
- `GET / POST / DELETE /` — Validated project document vault (`GET /:id/download/`)

## Notifications (`/api/v1/notifications/`)
- `GET / DELETE /` — Filterable by `severity`, `notification_type`, `is_read`
- `GET unread-count/`, `POST /:id/mark-read/`, `POST mark-all-read/`

## Analytics & Exports (`/api/v1/analytics/`)
- `GET dashboard/` — Role-aware KPIs & live database chart series
- `GET financial/` — Filterable by `project`, `category`, `date_from`, `date_to`
- `GET reports/:report_type/?export_format=pdf|xlsx|csv` — Formula-injection-safe exports across all 8 report types

## Local Machine Learning (`/api/v1/ml/`)
- `POST predict/cost-overrun/` — XGBoost + Logistic Regression inference
- `POST predict/delay/` — Random Forest Regressor + Classifier inference
- `POST predict/resources/` — Multi-output material, labour & equipment inference
- `GET models/`, `POST models/retrain/` — Model versions, metrics, feature importance & retraining (Admin/PM only)
- `GET history/` — Persisted prediction history
- `GET / POST datasets/` — Historical CSV upload & schema validator
