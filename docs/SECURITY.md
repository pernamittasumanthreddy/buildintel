# BuildIntel Security Overview

## Authentication & Tokens
- Custom email-based `accounts.User` with Django password hashing and validators
- Short-lived JWT access tokens + rotating refresh tokens
- Refresh tokens blacklisted on logout (`rest_framework_simplejwt.token_blacklist`)
- Public registration explicitly prevents self-escalation to `super_admin`

## Authorization & Multi-Tenancy
- Five roles enforced server-side: `super_admin`, `project_manager`, `site_engineer`, `inventory_manager`, `contractor`
- Organization-level query isolation via `core.permissions.get_org_queryset`
- Admin-only user/organization management; Admin/PM-only ML retraining and project mutation

## Data & Export Safety
- Document upload validation restricts extensions (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.docx`, `.xlsx`, `.csv`, `.txt`, `.dwg`, `.zip`) and size (`MAX_UPLOAD_SIZE_MB`)
- CSV & Excel exporters neutralize spreadsheet formula injection (`= + - @ \t \r`) and sanitize attachment filenames
- Audit logging records auth, project, material, and document events
