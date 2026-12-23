# BuildIntel — AI-Based Construction Project Intelligence Platform

A full-stack construction intelligence SaaS platform combining **project management, material inventory, labour, equipment, budgeting, Gantt scheduling, contractor management, documents, financial analytics, notifications, PDF/Excel/CSV reporting**, and **5 local Machine Learning prediction models** (zero paid external AI APIs).

## Architecture

```text
buildintel/
├── frontend/          # React + TypeScript + Vite + Tailwind CSS + Framer Motion + Recharts
├── backend/           # Django + DRF + JWT + Celery/Redis + ReportLab + openpyxl
│   ├── config/        # Settings, URLs, WSGI/ASGI, Celery
│   ├── core/          # Base models, RBAC permissions, audit logging, seed command
│   ├── organizations/ # Multi-tenant orgs, settings, audit logs
│   ├── accounts/      # Custom User, 5 roles, JWT auth & user management
│   ├── projects/      # Projects, milestones, tasks, daily progress, site issues
│   ├── inventory/     # Materials, suppliers, stock ledger & low-stock alerts
│   ├── labour/        # Workers, daily attendance, overtime & wage records
│   ├── equipment/     # Fleet assets, assignments, utilization & maintenance
│   ├── budgets/       # Multi-category budgets, expenses & financial transactions
│   ├── scheduling/    # Schedules, dependency-linked activities & Gantt data
│   ├── contractors/   # Contractors, agreements & payments
│   ├── documents/     # Validated file vault with secure downloads
│   ├── notifications/ # In-app alert feed & notification history
│   ├── analytics/     # Role dashboards, financial analytics & PDF/XLSX/CSV exports
│   └── ml_engine/     # Synthetic datasets, preprocessing, feature engineering, training & inference
├── tests/             # Pytest automated API & ML test suite
├── deployment/        # Dockerfiles & nginx config
└── docker-compose.yml # PostgreSQL, Redis, Django, Celery Worker/Beat & Frontend
```

## Quick Start (Local Development)

### 1. Backend & ML Engine
```bash
cd backend
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_buildintel
python manage.py runserver 8000
```
API docs available at `http://localhost:8000/api/docs/`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Docker Compose (Production-style with PostgreSQL & Redis)
```bash
cp .env.example .env
docker compose up --build
```

## Pre-Seeded Demo Accounts

All demo accounts use password: **`BuildIntel@2026`**

| Role | Email |
| :--- | :--- |
| Super Admin | `admin@buildintel.io` |
| Project Manager | `pm@buildintel.io` |
| Site Engineer | `engineer@buildintel.io` |
| Inventory Manager | `inventory@buildintel.io` |
| Contractor | `contractor@buildintel.io` |

## Machine Learning Engine & Transparency

BuildIntel trains 5 models locally under `backend/ml_engine/saved_models/`:
1. **Cost Overrun Prediction** — XGBoost Regressor + Logistic Regression Classifier
2. **Construction Delay Prediction** — Random Forest Regressor + Random Forest Classifier
3. **Material Demand Forecasting** — Multi-Output Random Forest Regressor (cement, steel, sand, bricks)
4. **Labour Requirement Prediction** — Random Forest Regressor
5. **Equipment Utilization Prediction** — Random Forest Regressor

> **Data Limitation Notice:** Initial development models are trained on clearly labeled **synthetic datasets** (`data_source="synthetic_development"`). Evaluation metrics (`R²`, `MAE`, `RMSE`, `Accuracy`, `F1`), feature importances, and limitations are displayed transparently in the AI Predictions console. Administrators can upload historical project CSVs and retrain models locally.

## Running Automated Tests

```bash
pytest tests -v
```
