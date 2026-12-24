# BuildIntel User Guide

Welcome to **BuildIntel — AI-Based Construction Project Intelligence Platform**.

## 1. Signing In by Role
Every role receives a tailored dashboard and permissions enforced server-side:

| Role | Demo Email | Primary Workflows |
| :--- | :--- | :--- |
| Super Admin | `admin@buildintel.io` | Users, Organizations, Settings, Role Matrix, Audit Logs, All Modules |
| Project Manager | `pm@buildintel.io` | Projects, Milestones/Tasks, Budgets, Scheduling, Contractors, Reports, AI Forecasts |
| Site Engineer | `engineer@buildintel.io` | Daily Progress Logs + Photos, Site Issues, Consumption, Equipment Tracking |
| Inventory Manager | `inventory@buildintel.io` | Materials, Reorder Suggestions, Stock Movements, Suppliers |
| Contractor | `contractor@buildintel.io` | Assigned Projects, Tasks, Schedules, Progress Updates |

Demo password for seeded accounts: `BuildIntel@2026`.

## 2. Core Workflows
- **Projects (`/projects` & `/projects/:id`)**: Create/edit/archive projects, click any project name to manage milestones, tasks, team assignments, and history. Export CSV/PDF progress summaries directly from the header.
- **Inventory (`/inventory`)**: Search/filter materials, add suppliers, log purchases/consumptions/returns, and review the **Reorder Suggestions** tab for low-stock items.
- **Labour (`/labour`)**: Register workers, bulk-mark daily attendance, generate payroll from attendance logs, and mark pending wages as paid.
- **Equipment (`/equipment`)**: Monitor fleet utilization, assign equipment to projects, schedule preventive/repair maintenance, and mark service completed.
- **Budgets & Financial Analytics (`/budgets`, `/analytics`)**: Edit 7-category project estimates, flag/approve expenses, filter by date/project/category, and export formula-safe PDF/XLSX/CSV reports.
- **Scheduling (`/scheduling`)**: Add dependency-linked activities, update dates/progress/status inline, and spot delayed critical-path tasks.
- **Contractors (`/contractors`)**: Register contractors, create agreements, record milestone payments, and inspect the payment ledger.
- **Documents (`/documents`)**: Filter by project/category/search, upload validated files, preview images/PDFs inline, and download securely.
- **AI Predictions (`/ai-predictions`)**: Run local **Cost Overrun**, **Delay Forecast**, and **30-Day Resource Demand** predictions, inspect feature importances and limitations, upload historical CSVs in **Datasets**, and retrain models locally.
