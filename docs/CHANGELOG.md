# Changelog

## v1.0.0 — Initial Production-Ready Release
### Added
- 14 integrated construction intelligence modules (Projects, Inventory, Labour, Equipment, Budgets, Scheduling/Gantt, Contractors, Documents, Progress/Issues, Financial Analytics, PDF/XLSX/CSV Exports, Notifications, Admin/RBAC, Local ML Engine)
- Animated React/TypeScript frontend with locally bundled construction photography and 5 role-based dashboards
- 5 local ML prediction pipelines with explainability, dataset validator, CSV uploader, and model card
- Complete Django Admin registrations (12 apps) and explicit `AppConfig` definitions (14 apps)
- Comprehensive DRF serializer validation across all core domain apps
- Docker Compose configuration, fixed frontend build context, production env template, and GitHub Actions CI with `pytest-cov`
- Multi-suite automated pytest coverage (`test_buildintel_api`, `test_rbac_security`, `test_ml_pipeline`, `test_reports_and_health`, `test_serializer_validations_*`, `test_django_admin_registry`)

### Fixed & Hardened
- Eliminated `Budget` pagination ordering and WhiteNoise `staticfiles` warnings
- Improved `equipment_utilization` ML R² from `0.3153` to `0.6496`
- Neutralized CSV/Excel formula injection and unsafe attachment filenames
- Added accessibility attributes (`role="alert"`, `aria-live`, `autoComplete`) on auth forms
- Fixed `deployment/Dockerfile.frontend` build context in `docker-compose.yml`
