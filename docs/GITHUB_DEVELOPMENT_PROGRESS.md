# BuildIntel — GitHub Development Progress

Tracks verified Git commits, pull requests, feature branches, module completion, and test results for [`pernamittasumanthreddy/buildintel`](https://github.com/pernamittasumanthreddy/buildintel).

## Repository Metrics (Verified Baseline & Running Totals)

| Metric | Baseline (Start) | Current (After Batch 5) | Target |
| :--- | ---: | ---: | ---: |
| Total Commits on `main` | 14 | 72 | 100+ |
| Total Pull Requests Created | 0 | 25 | 100+ |
| Merged Pull Requests | 0 | 25 | 100+ |
| Open Pull Requests | 0 | 0 | — |

> **Policy:** Every commit and PR must represent real, tested software development—no empty commits, no duplicate PRs, and no artificial LOC inflation.

## Batch 1 — Foundation, Real Bug Fixes & Core Workflow Gaps

| # | Branch | Scope | Labels | Status |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `docs/github-workflow-and-progress` | PR template, issue templates, progress tracker | `documentation`, `enhancement` | Merged (PR #1) |
| 2 | `fix/budget-queryset-ordering` | Default ordering on `Budget`, eliminate DRF pagination & WhiteNoise warnings | `bug`, `performance` | Merged (PR #2) |
| 3 | `feature/inventory-reorder-suggestions` | Add inventory reorder suggestion endpoint, positive-qty validation, UI tab & tests | `feature`, `testing` | Merged (PR #3) |
| 4 | `fix/ml-equipment-utilization-features` | Expose `active_hours_ratio` + `workers_per_machine` (`R² 0.3153 → 0.6496`) | `feature`, `enhancement` | Merged (PR #4) |
| 5 | `feature/project-detail-page` | Dedicated `/projects/:id` view with milestones, team members, history | `feature`, `enhancement` | Merged (PR #5) |

## Batch 2 — Security Hardening & End-to-End Module Workflows

| # | Branch | Scope | Labels | Status |
| :--- | :--- | :--- | :--- | :--- |
| 6 | `feature/security-csv-sanitization` | Formula-injection sanitization & safe filenames in CSV/Excel exports + tests | `security`, `testing` | Merged (PR #6) |
| 7 | `feature/labour-bulk-attendance` | Atomic `bulk-mark` attendance API, UI modal & tests | `feature`, `testing` | Merged (PR #7) |
| 8 | `feature/equipment-assignment-ui` | Project assignment modal & maintenance completion toggle in `EquipmentPage` | `feature`, `enhancement` | Merged (PR #8) |
| 9 | `feature/contractor-agreements-ui` | Create agreement & record payment modals in `ContractorsPage` | `feature`, `enhancement` | Merged (PR #9) |
| 10 | `feature/document-filter-preview` | Project/category/search filters & inline image/PDF preview modal in `DocumentsPage` | `feature`, `enhancement` | Merged (PR #10) |

## Batch 3 — Scheduling, Alerts, Finance, Budgets & RBAC Admin

| # | Branch | Scope | Labels | Status |
| :--- | :--- | :--- | :--- | :--- |
| 11 | `feature/scheduling-add-activity` | Add Activity modal with predecessor dependency & combined progress update | `feature`, `enhancement` | Merged (PR #11) |
| 12 | `feature/notifications-filters` | Severity/type/unread filters, empty state & dismiss action | `feature`, `enhancement` | Merged (PR #12) |
| 13 | `feature/financial-date-filters` | Date-range filter inputs, Clear Filters & export feedback banner | `feature`, `enhancement` | Merged (PR #13) |
| 14 | `feature/budget-editor-modal` | Interactive 7-category budget editor modal + sync regression test | `feature`, `testing` | Merged (PR #14) |
| 15 | `feature/admin-role-matrix` | Live Role Permissions Matrix tab & Create Organization modal | `feature`, `security` | Merged (PR #15) |

## Batch 4 — ML Uploads, Project Collaboration, Photos, Security UX & RBAC Tests

| # | Branch | Scope | Labels | Status |
| :--- | :--- | :--- | :--- | :--- |
| 16 | `feature/ml-dataset-upload-ui` | Historical CSV dataset upload & validation tab in `AIPredictionsPage` | `feature`, `enhancement` | Merged (PR #16) |
| 17 | `feature/project-detail-tasks-members` | Inline task creation/toggle & team member assignment in `ProjectDetailPage` | `feature`, `enhancement` | Merged (PR #17) |
| 18 | `feature/progress-photo-upload` | Project filter, multipart site photo upload & thumbnails in `ProgressPage` | `feature`, `enhancement` | Merged (PR #18) |
| 19 | `feature/settings-security-ux` | Avatar color swatch picker & live password strength meter in `SettingsPage` | `feature`, `enhancement` | Merged (PR #19) |
| 20 | `test/rbac-and-regression-suite` | 7 RBAC, privilege escalation, token blacklist & tenant isolation tests | `testing`, `security` | Merged (PR #20) |

## Batch 5 — Resilience, Admin Settings, Suppliers, Payroll & ML Unit Tests

| # | Branch | Scope | Labels | Status |
| :--- | :--- | :--- | :--- | :--- |
| 21 | `feature/ui-error-boundary` | React `ErrorBoundary` recovery screen wrapping app root | `enhancement`, `feature` | Merged (PR #21) |
| 22 | `feature/admin-org-settings-ui` | Organization alert threshold & settings modal in `AdminPage` | `feature`, `enhancement` | Merged (PR #22) |
| 23 | `feature/inventory-supplier-modal` | Add Supplier registration modal in `InventoryPage` | `feature`, `enhancement` | Merged (PR #23) |
| 24 | `feature/labour-wage-generation` | Atomic `generate-payroll` endpoint aggregating attendance logs + test | `feature`, `testing` | Merged (PR #24) |
| 25 | `test/ml-pipeline-unit-tests` | 5 pure unit tests for cleaner, features, validator, metrics & explainers | `testing`, `documentation` | Merged (PR #25) |

## Pending Backlog Toward 100+ Genuine Commits & PRs
- `feature/authentication`: refresh-token expiry tests, profile avatar selector, password strength meter
- `feature/role-management`: role permission matrix UI for Super Admin
- `feature/project-management`: inline milestone creation, task status board, member assignment modal
- `feature/labour-management`: bulk daily attendance sheet, monthly payroll summary chart
- `feature/equipment-allocation`: equipment assignment modal, maintenance completion toggle
- `feature/budget-estimation`: interactive budget editor form, contingency alert threshold config
- `feature/cost-prediction`: scenario comparison view, CSV historical dataset upload UI
- `feature/delay-prediction`: critical-path delay waterfall visualization
- `feature/resource-forecasting`: one-click PO draft generation from shortage forecast
- `feature/schedule-management`: add/edit schedule activity form & dependency selector
- `feature/contractor-management`: agreement creation & payment recording modals
- `feature/document-management`: category filter bar & inline image/PDF preview modal
- `feature/financial-analytics`: date-range filter inputs & export toast notifications
- `feature/notifications`: severity/type filters & notification preferences
- `feature/testing`: Vitest frontend unit tests & expanded Django permission/regression tests
- `feature/security-improvements`: rate-limit config, CSV formula-injection sanitization in exporters

## Test Verification Log
- Backend & ML (`pytest tests -v`): **10 passed, 0 failed** (0 Budget pagination or WhiteNoise warnings)
- Frontend (`npx tsc --noEmit`): **0 errors**
- ML note: `equipment_utilization` R² improved from **`0.3153`** → **`0.6496`** (MAE `6.545%` → `4.630%`) in PR #4.
