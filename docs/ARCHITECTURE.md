# BuildIntel System Architecture

## Layers
1. **Presentation Layer (`frontend/`)**
   - React 18 + TypeScript + Vite
   - Architectural design system built on Tailwind CSS (`#202522`, `#F5F3ED`, `#E97835`, `#A5A7A3`, `#344B3C`)
   - Framer Motion micro-interactions honoring `prefers-reduced-motion`
   - Recharts backed exclusively by live REST API aggregates
   - React Hook Form + Zod schema validation

2. **Application & API Layer (`backend/`)**
   - Django + Django REST Framework with OpenAPI schema at `/api/docs/`
   - JWT access/refresh token rotation with blacklist-on-logout (`djangorestframework-simplejwt`)
   - Strict organization-level data isolation via `core.permissions.get_org_queryset`
   - Role-based access control across 5 roles (`super_admin`, `project_manager`, `site_engineer`, `inventory_manager`, `contractor`)
   - Audit logging for authentication, project, material, and document events
   - PDF (ReportLab), Excel (openpyxl), and CSV exporters across 8 report types

3. **Machine Learning Layer (`backend/ml_engine/`)**
   - Completely local execution (no paid external AI APIs)
   - Modular directories: `datasets/`, `preprocessing/`, `feature_engineering/`, `training/`, `evaluation/`, `explainability/`, `prediction/`, `saved_models/`
   - Synthetic development datasets clearly tagged (`data_source="synthetic_development"`)
   - Admin/PM CSV upload validator and model retraining endpoint (`/api/v1/ml/models/retrain/`)

4. **Data & Infrastructure Layer**
   - PostgreSQL 16 in Docker Compose (automatic SQLite fallback for zero-dependency local dev/testing)
   - Redis 7 + Celery Worker/Beat for async background jobs
   - GitHub Actions CI running backend migrations, pytest suite, and frontend TypeScript/Vite build
