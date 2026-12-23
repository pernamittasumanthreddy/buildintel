"""
Idempotent database seeding and local ML training command for BuildIntel.
Populates realistic initial demonstration data across all 14 modules and all 5 roles.
"""

from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Role, User
from budgets.models import Budget, Expense, FinancialTransaction
from contractors.models import Contractor, ContractorAgreement, ContractorPayment
from equipment.models import Equipment, EquipmentAssignment, MaintenanceRecord
from inventory.models import InventoryTransaction, Material, Supplier
from labour.models import Attendance, Labourer, WageRecord
from ml_engine.models import MLModelVersion
from ml_engine.prediction.service import predict_cost_overrun, predict_delay, predict_resources
from ml_engine.training.trainer import train_all_models
from notifications.models import Notification
from organizations.models import Organization, OrganizationSettings
from projects.models import (
    ProgressUpdate,
    Project,
    ProjectHistory,
    ProjectMember,
    ProjectMilestone,
    ProjectTask,
    SiteIssue,
)
from scheduling.models import ProjectSchedule, ScheduleActivity


class Command(BaseCommand):
    help = "Seeds BuildIntel with realistic construction demo data and trains local ML models."

    def add_arguments(self, parser):
        parser.add_argument("--skip-ml", action="store_true", help="Skip ML training step")

    @transaction.atomic
    def handle(self, *args, **options):
        self.stdout.write("Seeding BuildIntel database...")

        org, _ = Organization.objects.get_or_create(
            slug="apex-build-corp",
            defaults={
                "name": "Apex Build Corporation",
                "registration_number": "ABC-2018-4492",
                "email": "ops@apexbuild.example.com",
                "phone": "+1 (415) 555-0192",
                "website": "https://apexbuild.example.com",
                "address": "480 Market Street, Suite 1400",
                "city": "San Francisco",
                "country": "United States",
                "currency": "USD",
            },
        )
        OrganizationSettings.objects.get_or_create(organization=org)

        # Secondary org for Super Admin multi-tenant visibility
        org2, _ = Organization.objects.get_or_create(
            slug="meridian-infra",
            defaults={
                "name": "Meridian Infrastructure Group",
                "registration_number": "MIG-2020-8814",
                "email": "hello@meridianinfra.example.com",
                "city": "Austin",
                "country": "United States",
            },
        )
        OrganizationSettings.objects.get_or_create(organization=org2)

        users_spec = [
            ("admin@buildintel.io", "Elena", "Vance", Role.SUPER_ADMIN, "Platform Administrator", "#202522", True),
            ("pm@buildintel.io", "Marcus", "Thorne", Role.PROJECT_MANAGER, "Senior Project Manager", "#E97835", False),
            ("engineer@buildintel.io", "Priya", "Nair", Role.SITE_ENGINEER, "Lead Site Engineer", "#344B3C", False),
            ("inventory@buildintel.io", "David", "Okafor", Role.INVENTORY_MANAGER, "Head of Procurement & Stock", "#5E625D", False),
            ("contractor@buildintel.io", "Carlos", "Mendez", Role.CONTRACTOR, "Structural Subcontractor Lead", "#A94916", False),
        ]
        users = {}
        for email, fn, ln, role, title, color, is_super in users_spec:
            user, created = User.objects.get_or_create(
                email=email,
                defaults={
                    "first_name": fn,
                    "last_name": ln,
                    "role": role,
                    "organization": org,
                    "job_title": title,
                    "avatar_color": color,
                    "is_staff": is_super,
                    "is_superuser": is_super,
                },
            )
            if created:
                user.set_password("BuildIntel@2026")
                user.save()
            users[role] = user

        pm = users[Role.PROJECT_MANAGER]
        eng = users[Role.SITE_ENGINEER]
        inv_mgr = users[Role.INVENTORY_MANAGER]
        cont_user = users[Role.CONTRACTOR]

        today = date.today()
        projects_spec = [
            ("BI-101", "Harborview Commercial Tower", "Waterfront District, Pier 14", "San Francisco", "commercial", "active", "Harborview Realty", 92000, 18, 420, -140, 280, 14800000, 52, 56, 4),
            ("BI-102", "Oakridge Residential Commons", "2400 Oakridge Blvd", "San Jose", "residential", "delayed", "Oakridge Estates", 68000, 12, 360, -200, 160, 8900000, 44, 62, 11),
            ("BI-103", "MetroTech Data & Logistics Hub", "Industrial Park Zone B", "Oakland", "industrial", "active", "MetroTech Systems", 145000, 4, 480, -90, 390, 19500000, 29, 31, 2),
            ("BI-104", "St. Jude Outpatient Pavilion", "880 Medical Center Way", "Palo Alto", "healthcare", "active", "St. Jude Health", 54000, 6, 390, -260, 130, 12400000, 74, 72, 3),
            ("BI-105", "Bayfront Transit Overpass", "Highway 101 Interchange", "Redwood City", "infrastructure", "completed", "CalTransit Authority", 110000, 2, 540, -560, -20, 16200000, 100, 100, 7),
            ("BI-106", "Westside STEM Innovation Center", "410 University Ave", "Berkeley", "educational", "planning", "Westside Board", 42000, 5, 320, 20, 340, 7600000, 4, 0, 0),
        ]
        projects = []
        for (code, name, loc, city, ptype, status, client, area, floors, dur, s_off, e_off, budget, comp, plan, w_days) in projects_spec:
            p, created = Project.objects.get_or_create(
                organization=org,
                code=code,
                defaults={
                    "name": name,
                    "location": loc,
                    "city": city,
                    "description": f"{name} — full turnkey {ptype.replace('_', ' ')} construction delivery with AI-assisted cost, delay, and resource controls.",
                    "project_type": ptype,
                    "status": status,
                    "client_name": client,
                    "area_sqft": area,
                    "floors": floors,
                    "estimated_duration_days": dur,
                    "start_date": today + timedelta(days=s_off),
                    "expected_completion_date": today + timedelta(days=e_off),
                    "actual_completion_date": today + timedelta(days=e_off) if status == "completed" else None,
                    "estimated_budget": budget,
                    "completion_percent": comp,
                    "planned_progress_percent": plan,
                    "weather_delay_days": w_days,
                    "manager": pm,
                    "created_by": pm,
                },
            )
            projects.append(p)
            if created:
                for u, rlabel in [(pm, "Project Manager"), (eng, "Lead Site Engineer"), (cont_user, "Structural Contractor")]:
                    ProjectMember.objects.get_or_create(project=p, user=u, defaults={"role_on_project": rlabel})
                ProjectHistory.objects.create(project=p, actor=pm, event_type="created", description=f"Project {code} initialized.")

                # Milestones
                ms_list = [
                    ("Site Excavation & Foundation", -90, "completed", 20, 1),
                    ("Primary Structural Frame", -30, "completed" if comp >= 50 else "in_progress", 25, 2),
                    ("MEP Rough-In & Core Systems", 25, "in_progress" if comp >= 30 else "pending", 20, 3),
                    ("Envelope & Facade Cladding", 70, "delayed" if status == "delayed" else "pending", 20, 4),
                    ("Interior Commissioning & Handover", 130, "completed" if status == "completed" else "pending", 15, 5),
                ]
                for title, due_off, ms_status, weight, order in ms_list:
                    ProjectMilestone.objects.create(
                        project=p,
                        title=title,
                        due_date=today + timedelta(days=due_off),
                        completed_date=today + timedelta(days=due_off) if ms_status == "completed" else None,
                        status=ms_status,
                        weight_percent=weight,
                        order=order,
                    )

                # Tasks
                tasks = [
                    ("Verify rebar inspection reports", "high", "done" if comp > 40 else "in_progress", eng),
                    ("Coordinate tower crane lift window", "critical", "in_progress", cont_user),
                    ("Complete Level 4 slab concrete pour", "high", "todo" if comp < 35 else "review", eng),
                    ("Submit updated HVAC duct shop drawings", "medium", "blocked" if status == "delayed" else "todo", cont_user),
                ]
                for t_title, prio, t_status, assignee in tasks:
                    ProjectTask.objects.create(
                        project=p, title=t_title, priority=prio, status=t_status,
                        assigned_to=assignee, due_date=today + timedelta(days=14),
                        completion_percent=100 if t_status == "done" else (55 if t_status == "in_progress" else 15),
                    )

                # Daily progress updates
                for d_off, delta in [(21, 10), (14, 6), (7, 3), (0, 0)]:
                    prog = max(0, comp - delta)
                    ProgressUpdate.objects.create(
                        project=p, reported_by=eng, date=today - timedelta(days=d_off),
                        summary=f"Structural and MEP crews maintained steady output at {prog}% overall completion.",
                        work_completed="Concrete curing, formwork stripping, and vertical conduit runs.",
                        progress_percent=prog, planned_percent=max(0, plan - delta),
                        workers_on_site=38 if p.area_sqft > 60000 else 22,
                        weather_condition="Clear" if d_off != 14 else "Light Rain",
                        weather_delay_hours=2.0 if d_off == 14 else 0.0,
                    )

                if status in ("active", "delayed"):
                    SiteIssue.objects.create(
                        project=p, reported_by=eng,
                        title="Delayed steel truss delivery from port depot",
                        description="Batch #ST-408 held for customs inspection; crane lift schedule adjusted by 48 hours.",
                        category="Logistics",
                        severity="high" if status == "delayed" else "medium",
                        status="open",
                    )

                # Budgets & multi-month expenses
                b = Budget.objects.create(
                    project=p,
                    material_estimated=round(budget * 0.36, 2),
                    labour_estimated=round(budget * 0.24, 2),
                    equipment_estimated=round(budget * 0.12, 2),
                    transport_estimated=round(budget * 0.05, 2),
                    contractor_estimated=round(budget * 0.12, 2),
                    misc_estimated=round(budget * 0.03, 2),
                    contingency_estimated=round(budget * 0.08, 2),
                    notes="Baseline approved project budget with 8% contingency reserve.",
                )
                spend_factor = (comp / 100.0) * (1.16 if status == "delayed" else 0.97)
                if spend_factor > 0.02:
                    months_back = [150, 120, 90, 60, 30, 5]
                    cat_weights = [("material", 0.38), ("labour", 0.26), ("equipment", 0.14), ("contractor", 0.14), ("transport", 0.05), ("misc", 0.03)]
                    for m_idx, d_back in enumerate(months_back):
                        cat, w = cat_weights[m_idx % len(cat_weights)]
                        amt = round(budget * spend_factor * (1 / len(months_back)) * (0.85 + 0.3 * (m_idx % 2)), 2)
                        exp = Expense.objects.create(
                            project=p, category=cat,
                            title=f"{cat.title()} package — Phase {m_idx + 1}",
                            amount=amt, expense_date=today - timedelta(days=d_back),
                            vendor=f"Tier-1 {cat.title()} Partner",
                            invoice_number=f"INV-{code}-{100 + m_idx}",
                            recorded_by=pm,
                        )
                        FinancialTransaction.objects.create(
                            project=p, expense=exp, direction="outflow",
                            category=cat, amount=amt, transaction_date=exp.expense_date,
                            reference=exp.invoice_number, notes=exp.title,
                        )
                        # Add a second expense entry in recent months for richer breakdown
                        if m_idx >= 3:
                            cat2 = "material" if cat != "material" else "labour"
                            amt2 = round(amt * 0.65, 2)
                            exp2 = Expense.objects.create(
                                project=p, category=cat2,
                                title=f"Site {cat2} disbursement — {code}",
                                amount=amt2, expense_date=today - timedelta(days=d_back - 7),
                                vendor=f"Regional {cat2.title()} Supply",
                                invoice_number=f"INV-{code}-{200 + m_idx}",
                                recorded_by=pm,
                            )
                            FinancialTransaction.objects.create(
                                project=p, expense=exp2, direction="outflow",
                                category=cat2, amount=amt2, transaction_date=exp2.expense_date,
                                reference=exp2.invoice_number, notes=exp2.title,
                            )

                # Schedule & Gantt activities
                sched = ProjectSchedule.objects.create(
                    project=p,
                    baseline_start=p.start_date,
                    baseline_end=p.expected_completion_date,
                    notes="Critical path baseline schedule.",
                )
                act_specs = [
                    ("Site Clearing & Earthworks", "Preparation", "Earthworks Crew A", -120, -85, 100, "completed"),
                    ("Deep Pile Foundation", "Foundation", "Foundation Team", -85, -40, 100 if comp >= 35 else 60, "completed" if comp >= 35 else "in_progress"),
                    ("Reinforced Concrete Core", "Superstructure", "Structural Crew", -45, 25, min(100, comp + 10), "delayed" if status == "delayed" else "in_progress"),
                    ("Facade & Glazing System", "Envelope", "Apex Glazing Co.", 15, 80, 15 if comp >= 50 else 0, "not_started" if comp < 50 else "in_progress"),
                    ("MEP Installation & Testing", "Systems", "VoltMEP Partners", 35, 110, 40 if comp >= 70 else 0, "in_progress" if comp >= 70 else "not_started"),
                    ("Final QA & Handover", "Closeout", "Project QA Team", 105, 145, 100 if status == "completed" else 0, "completed" if status == "completed" else "not_started"),
                ]
                prev = None
                for idx, (aname, phase, team, st, en, aprog, astatus) in enumerate(act_specs):
                    act = ScheduleActivity.objects.create(
                        schedule=sched, name=aname, phase=phase, assigned_team=team,
                        planned_start=today + timedelta(days=st),
                        planned_end=today + timedelta(days=en),
                        progress_percent=aprog, status=astatus, depends_on=prev, order=idx,
                    )
                    prev = act

        # Suppliers & Inventory
        suppliers_spec = [
            ("Pacific Cement & Aggregates", "Hannah Brooks", "cement, sand, aggregates", "hannah@pacificcement.example.com", 4.8),
            ("Sierra Structural Steel", "Kenji Sato", "steel, structural rebar", "sales@sierrasteel.example.com", 4.7),
            ("WestCoast Masonry & Finishes", "Amara Patel", "bricks, tiles, paint", "orders@wcmasonry.example.com", 4.4),
            ("CoreVolt MEP Supply", "Liam Gallagher", "electrical, plumbing", "mep@corevolt.example.com", 4.6),
        ]
        suppliers = []
        for sname, contact, cats, email, rating in suppliers_spec:
            s, _ = Supplier.objects.get_or_create(
                organization=org, name=sname,
                defaults={"contact_person": contact, "material_categories": cats, "email": email, "phone": "+1 415 555 0144", "rating": rating},
            )
            suppliers.append(s)

        materials_spec = [
            ("OPC 53 Grade Cement", "MAT-CEM-01", "cement", "bags", 9.80, 1450, 1800, suppliers[0], "Yard A - Silo 1"),  # LOW STOCK
            ("TMT Fe-550D Steel Rebar", "MAT-STL-01", "steel", "tons", 920.00, 42, 60, suppliers[1], "Yard B - Bay 2"),     # LOW STOCK
            ("Washed River Sand", "MAT-SND-01", "sand", "m3", 48.00, 620, 250, suppliers[0], "Yard A - Pit 3"),
            ("Fly Ash Structural Bricks", "MAT-BRK-01", "bricks", "units", 0.34, 85000, 40000, suppliers[2], "Yard C - Stack 4"),
            ("20mm Crushed Granite Aggregate", "MAT-AGG-01", "aggregates", "m3", 54.00, 480, 200, suppliers[0], "Yard A - Pit 1"),
            ("Exterior Weatherproof Paint", "MAT-PNT-01", "paint", "liters", 14.50, 320, 400, suppliers[2], "Warehouse 2"),   # LOW STOCK
            ("Porcelain Vitrified Tiles", "MAT-TIL-01", "tiles", "sqft", 3.90, 18500, 5000, suppliers[2], "Warehouse 1"),
            ("Structural Grade Timber", "MAT-TMB-01", "timber", "m3", 420.00, 95, 40, suppliers[1], "Yard B - Rack 1"),
            ("Armored Copper Cable 4C", "MAT-ELC-01", "electrical", "meters", 11.20, 4200, 1500, suppliers[3], "MEP Vault"),
            ("HDPE Drainage Pipe 150mm", "MAT-PLB-01", "plumbing", "meters", 18.40, 1600, 500, suppliers[3], "MEP Vault"),
        ]
        if not Material.objects.filter(organization=org).exists():
            for name, sku, cat, unit, price, qty, min_qty, sup, loc in materials_spec:
                mat = Material.objects.create(
                    organization=org, name=name, sku=sku, category=cat, unit=unit,
                    unit_price=price, available_quantity=qty, minimum_stock_level=min_qty,
                    primary_supplier=sup, warehouse_location=loc,
                )
                for m_idx, d_back in enumerate([120, 90, 60, 30, 7]):
                    InventoryTransaction.objects.create(
                        material=mat, project=projects[m_idx % 4], supplier=sup,
                        transaction_type="purchase" if m_idx % 2 == 0 else "consumption",
                        quantity=Decimal(str(round(min_qty * (0.25 if m_idx % 2 == 0 else 0.18), 1))),
                        unit_price=price, transaction_date=today - timedelta(days=d_back),
                        reference_number=f"TX-{sku}-{m_idx}", recorded_by=inv_mgr,
                    )

        # Labourers
        if not Labourer.objects.filter(organization=org).exists():
            labour_spec = [
                ("WRK-01", "Robert Hayes", "Tower Crane Operator", "master", 340, "assigned", projects[0]),
                ("WRK-02", "Miguel Santos", "Steel Fixer", "skilled", 230, "assigned", projects[0]),
                ("WRK-03", "Amina Hassan", "Master Electrician", "master", 285, "assigned", projects[1]),
                ("WRK-04", "James Kowalski", "Formwork Carpenter", "skilled", 220, "assigned", projects[2]),
                ("WRK-05", "Deepak Verma", "Mason", "skilled", 210, "assigned", projects[1]),
                ("WRK-06", "Sarah Jenkins", "Plumbing Lead", "skilled", 245, "available", None),
                ("WRK-07", "Victor Alvarez", "Certified Welder", "skilled", 255, "assigned", projects[3]),
                ("WRK-08", "Daniel Kim", "Heavy Equipment Operator", "master", 310, "available", None),
                ("WRK-09", "Samuel Boateng", "Site Helper", "unskilled", 145, "assigned", projects[0]),
                ("WRK-10", "Lucas Ferreira", "Concrete Finisher", "semi_skilled", 190, "on_leave", projects[2]),
            ]
            for code, name, cat, skill, wage, avail, proj in labour_spec:
                w = Labourer.objects.create(
                    organization=org, employee_code=code, full_name=name, category=cat,
                    skill_level=skill, daily_wage=wage, availability=avail,
                    current_project=proj, joined_date=today - timedelta(days=240),
                )
                if proj:
                    for d_back in range(5):
                        Attendance.objects.create(
                            labourer=w, project=proj, date=today - timedelta(days=d_back),
                            status="overtime" if d_back == 2 else "present",
                            hours_worked=8.0, overtime_hours=2.0 if d_back == 2 else 0.0,
                        )
                    WageRecord.objects.create(
                        labourer=w, project=proj,
                        period_start=today - timedelta(days=30), period_end=today - timedelta(days=1),
                        days_worked=24, total_hours=192, overtime_hours=8, payment_status="paid",
                        paid_date=today - timedelta(days=1),
                    )

        # Equipment
        if not Equipment.objects.filter(organization=org).exists():
            eq_spec = [
                ("EQ-TC-01", "Liebherr 280 EC-H Tower Crane", "Tower Crane", "Liebherr", "in_use", 1850, 145, 86, 1240, 18, projects[0]),
                ("EQ-EX-02", "CAT 336 Hydraulic Excavator", "Excavator", "Caterpillar", "in_use", 980, 110, 79, 980, 26, projects[2]),
                ("EQ-CP-03", "Putzmeister Concrete Boom Pump", "Concrete Pump", "Putzmeister", "in_use", 1250, 130, 38, 410, 42, projects[1]),  # UNDERUTILIZED
                ("EQ-LD-04", "Volvo L120H Wheel Loader", "Loader", "Volvo CE", "available", 680, 82, 62, 640, 12, None),
                ("EQ-DT-05", "Komatsu HD465 Dump Truck", "Dump Truck", "Komatsu", "maintenance", 740, 95, 54, 880, 64, None),
                ("EQ-BM-06", "Batching Concrete Mixer 60m3/h", "Concrete Mixer", "Schwing Stetter", "in_use", 890, 98, 88, 1120, 14, projects[3]),
            ]
            for code, name, cat, mfg, status, rate, op_cost, util, hrs, dt, proj in eq_spec:
                eq = Equipment.objects.create(
                    organization=org, asset_code=code, name=name, category=cat, manufacturer=mfg,
                    status=status, daily_rental_rate=rate, operating_cost_per_hour=op_cost,
                    utilization_percent=util, total_hours_logged=hrs, downtime_hours=dt,
                    last_maintenance_date=today - timedelta(days=45),
                    next_maintenance_date=today + timedelta(days=15 if status != "maintenance" else 2),
                )
                if proj:
                    EquipmentAssignment.objects.create(
                        equipment=eq, project=proj, assigned_from=today - timedelta(days=60),
                        hours_used=Decimal(str(round(hrs * 0.4, 1))),
                    )
                MaintenanceRecord.objects.create(
                    equipment=eq, maintenance_type="repair" if status == "maintenance" else "preventive",
                    scheduled_date=today + timedelta(days=2 if status == "maintenance" else 18),
                    cost=3400 if status == "maintenance" else 1150,
                    downtime_hours=12 if status == "maintenance" else 4,
                    technician="Apex Fleet Maintenance",
                    description="Hydraulic pressure check, cable inspection, and lubrication service.",
                    is_completed=False,
                )

        # Contractors
        if not Contractor.objects.filter(organization=org).exists():
            c1 = Contractor.objects.create(
                organization=org, company_name="Mendez Structural Steelworks",
                contact_person="Carlos Mendez", specialty="Structural Steel & Rebar",
                email="carlos@mendezsteel.example.com", phone="+1 415 555 0177",
                license_number="CA-STR-99210", performance_rating=4.7, on_time_delivery_rate=93.5,
            )
            c2 = Contractor.objects.create(
                organization=org, company_name="VoltMEP Engineering Partners",
                contact_person="Sophia Lin", specialty="Electrical & HVAC MEP",
                email="sophia@voltmep.example.com", phone="+1 415 555 0188",
                license_number="CA-MEP-44102", performance_rating=4.5, on_time_delivery_rate=89.0,
            )
            c3 = Contractor.objects.create(
                organization=org, company_name="GoldenGate Facade Systems",
                contact_person="Owen Fletcher", specialty="Curtain Wall & Glazing",
                email="owen@ggfacade.example.com", phone="+1 415 555 0166",
                license_number="CA-GLZ-77281", performance_rating=4.2, on_time_delivery_rate=84.5,
            )
            ag1 = ContractorAgreement.objects.create(
                contractor=c1, project=projects[0], contract_number="CNT-BI101-STR",
                scope_of_work="Fabrication and erection of primary structural steel framing Levels 1-18.",
                estimated_value=2400000, start_date=today - timedelta(days=120),
                end_date=today + timedelta(days=90), work_completion_percent=58, status="active",
            )
            ag2 = ContractorAgreement.objects.create(
                contractor=c2, project=projects[1], contract_number="CNT-BI102-MEP",
                scope_of_work="Complete rough-in electrical, fire suppression, and HVAC ductwork.",
                estimated_value=1450000, start_date=today - timedelta(days=100),
                end_date=today + timedelta(days=75), work_completion_percent=41, status="active",
            )
            ag3 = ContractorAgreement.objects.create(
                contractor=c3, project=projects[3], contract_number="CNT-BI104-GLZ",
                scope_of_work="Thermal-break aluminum curtain wall and acoustic glazing installation.",
                estimated_value=1180000, start_date=today - timedelta(days=80),
                end_date=today + timedelta(days=40), work_completion_percent=76, status="active",
            )
            ContractorPayment.objects.create(agreement=ag1, amount=1120000, payment_date=today - timedelta(days=30), reference="PAY-001", milestone_note="Levels 1-10 erected")
            ContractorPayment.objects.create(agreement=ag2, amount=610000, payment_date=today - timedelta(days=20), reference="PAY-002", milestone_note="Phase 2 rough-in draw")
            ContractorPayment.objects.create(agreement=ag3, amount=840000, payment_date=today - timedelta(days=12), reference="PAY-003", milestone_note="South elevation glazed")

        # Notifications
        if not Notification.objects.filter(organization=org).exists():
            notifs = [
                ("low_stock", "warning", "Low Stock: OPC 53 Grade Cement", "Stock dropped to 1,450 bags (minimum threshold: 1,800 bags). Reorder advised.", projects[0], "/inventory"),
                ("low_stock", "warning", "Low Stock: TMT Fe-550D Steel Rebar", "Only 42 tons remaining vs 60-ton safety buffer across active towers.", projects[0], "/inventory"),
                ("project_delay", "critical", "Schedule Slip: Oakridge Residential Commons", "Actual progress (44%) trails baseline (62%) by 18 points.", projects[1], "/scheduling"),
                ("equipment_maintenance", "info", "Service Due: Komatsu HD465 Dump Truck", "Hydraulic repair maintenance scheduled within 48 hours.", None, "/equipment"),
                ("milestone_upcoming", "info", "Upcoming Milestone: MEP Rough-In", "Due in 25 days for Harborview Commercial Tower.", projects[0], "/projects"),
                ("contractor_deadline", "warning", "Contract Review: GoldenGate Facade", "76% complete with 40 days remaining on glazing package.", projects[3], "/contractors"),
            ]
            for ntype, sev, title, msg, proj, link in notifs:
                Notification.objects.create(
                    organization=org, project=proj, notification_type=ntype,
                    severity=sev, title=title, message=msg, link=link,
                )

        if not options.get("skip_ml"):
            self.stdout.write("Training local ML models on synthetic development datasets...")
            results = train_all_models(Path(settings.ML_DATASETS_DIR), Path(settings.ML_SAVED_MODELS_DIR))
            for item in results:
                MLModelVersion.objects.filter(model_type=item["model_type"]).update(is_active=False)
                MLModelVersion.objects.create(**item, is_active=True)

            # Seed initial AI predictions for active/delayed projects
            for p in projects[:4]:
                if not p.predictions.exists():
                    predict_cost_overrun({
                        "project_id": p.id,
                        "material_price_index": 1.18 if p.status == "delayed" else 1.06,
                        "historical_expenditure": float(p.estimated_budget) * (float(p.completion_percent) / 100.0) * (1.16 if p.status == "delayed" else 0.98),
                        "resource_utilization": 0.64 if p.status == "delayed" else 0.82,
                        "scope_changes": 4 if p.status == "delayed" else 1,
                    }, pm, p)
                    predict_delay({
                        "project_id": p.id,
                        "labour_availability": 0.71 if p.status == "delayed" else 0.88,
                        "material_shortage_score": 0.58 if p.status == "delayed" else 0.22,
                        "equipment_downtime_hours": 68 if p.status == "delayed" else 18,
                    }, pm, p)
                    predict_resources({"project_id": p.id}, pm, p)

        self.stdout.write(self.style.SUCCESS("BuildIntel seed complete!"))
        self.stdout.write("Demo accounts (password: BuildIntel@2026):")
        for email, _, _, role, *_ in users_spec:
            self.stdout.write(f"  - {role:18s}: {email}")
