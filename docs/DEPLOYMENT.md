# BuildIntel Production Deployment Guide

## Prerequisites
- Docker Engine 24+ and Docker Compose v2
- Domain with TLS certificate (Nginx / Caddy / Cloud Load Balancer)
- Persistent volumes for PostgreSQL data and uploaded project documents

## 1. Environment Configuration
Copy `.env.example` to `.env` and replace all development defaults:
- Generate a strong `DJANGO_SECRET_KEY` (50+ random characters)
- Set `DJANGO_DEBUG=False`
- Restrict `DJANGO_ALLOWED_HOSTS` and `DJANGO_CORS_ALLOWED_ORIGINS` to your production domain(s)
- Configure a strong `POSTGRES_PASSWORD`
- Set `CELERY_TASK_ALWAYS_EAGER=False` so Celery executes jobs asynchronously via Redis

## 2. Launch Stack
```bash
docker compose up --build -d
docker compose ps
```
Verify startup health:
```bash
curl -fsS https://your-domain/api/health/
```
Confirm `"status": "ok"`, `"database": "connected"`, and `"ml_models_ready": true`.

## 3. Initial Admin Setup
```bash
docker compose exec backend python manage.py migrate
docker compose exec backend python manage.py collectstatic --noinput
docker compose exec backend python manage.py createsuperuser
```
> Do **not** run `seed_buildintel` on a live production database with real client data—it populates demonstration organizations and sample credentials.

## 4. Database Backups
```bash
docker compose exec -T db pg_dump -U buildintel buildintel | gzip > buildintel_$(date +%F).sql.gz
```
Schedule daily backups and test restoration periodically.

## 5. ML Model Retraining Workflow
1. Upload validated historical project CSVs via **AI Predictions → Datasets** (or `/api/v1/ml/datasets/`).
2. Trigger retraining via **Retrain All Models** (Super Admin / Project Manager only).
3. Review updated `R²`, `MAE`, `RMSE`, `Accuracy`, and `F1` scores before relying on forecasts operationally.
