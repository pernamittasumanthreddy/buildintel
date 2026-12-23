import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BrainCircuit,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  HardHat,
  Package,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedCounter, MetricTile, PageHeader, ProgressBar, StatusBadge } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { DashboardData } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';

const CHART_COLORS = ['#202522', '#E97835', '#344B3C', '#A5A7A3', '#60836B', '#D1601F'];

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/analytics/dashboard/')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return (
      <div className="space-y-6">
        <div className="h-14 w-72 animate-pulse rounded-lg bg-charcoal/10" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-white" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-xl bg-white" />
          <div className="h-72 animate-pulse rounded-xl bg-white" />
        </div>
      </div>
    );
  }

  const { kpis, charts, low_stock_items, upcoming_milestones, recent_activities } = data;
  const role = user?.role || 'project_manager';

  const roleHeadline: Record<string, { eyebrow: string; title: string; subtitle: string }> = {
    super_admin: {
      eyebrow: 'Executive Control Plane',
      title: 'Organization-Wide Command Center',
      subtitle: `Monitoring ${kpis.organizations_count} construction organization(s), ${kpis.users_count} registered users, and ${kpis.total_projects} portfolio builds.`,
    },
    project_manager: {
      eyebrow: 'Project Management Dashboard',
      title: `Welcome back, ${user?.first_name}`,
      subtitle: 'Live project progress, budget burn rates, resource readiness, and local ML risk signals.',
    },
    site_engineer: {
      eyebrow: 'Field Engineering Console',
      title: `Site Operations — ${user?.first_name}`,
      subtitle: 'Track daily progress, site issues, material consumption, and assigned equipment uptime.',
    },
    inventory_manager: {
      eyebrow: 'Procurement & Inventory Control',
      title: `Stock & Supply Dashboard`,
      subtitle: 'Live material quantities, low-stock reorder alerts, and supplier-wise consumption trends.',
    },
    contractor: {
      eyebrow: 'Contractor Execution Portal',
      title: `Assigned Builds — ${user?.first_name}`,
      subtitle: 'View assigned project milestones, active work tasks, and schedule deadlines.',
    },
  };
  const header = roleHeadline[role] || roleHeadline.project_manager;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={header.eyebrow}
        title={header.title}
        subtitle={header.subtitle}
        actions={
          <>
            <Link
              to="/ai-predictions"
              className="inline-flex items-center gap-2 rounded-lg bg-safety px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-safety-600"
            >
              <BrainCircuit className="h-4 w-4" /> Run AI Prediction
            </Link>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 rounded-lg border border-charcoal/15 bg-white px-4 py-2 text-sm font-semibold text-charcoal hover:bg-offwhite-200"
            >
              View Projects <ArrowUpRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      {/* Role-Specific Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {role === 'inventory_manager' ? (
          <>
            <MetricTile label="Tracked Materials" value={<AnimatedCounter value={kpis.total_materials} />} hint="Active SKUs in stock" icon={<Package className="h-5 w-5" />} />
            <MetricTile label="Low-Stock Alerts" value={<AnimatedCounter value={kpis.low_stock_alerts} />} hint="Below minimum threshold" accent="safety" icon={<AlertTriangle className="h-5 w-5" />} />
            <MetricTile label="Active Projects" value={<AnimatedCounter value={kpis.active_projects} />} hint="Drawing site consumables" accent="forest" icon={<Building2 className="h-5 w-5" />} />
            <MetricTile label="Total Expenditure" value={formatCurrency(kpis.actual_expenditure, true)} hint="Recorded spend across sites" icon={<Wallet className="h-5 w-5" />} />
          </>
        ) : role === 'site_engineer' ? (
          <>
            <MetricTile label="Active Builds" value={<AnimatedCounter value={kpis.active_projects} />} hint={`${kpis.delayed_projects} flagged delayed`} accent="forest" icon={<Building2 className="h-5 w-5" />} />
            <MetricTile label="Open Site Issues" value={<AnimatedCounter value={kpis.open_issues} />} hint="Awaiting resolution" accent="safety" icon={<AlertTriangle className="h-5 w-5" />} />
            <MetricTile label="Workforce Total" value={<AnimatedCounter value={kpis.total_workers} />} hint={`${kpis.available_workers} available now`} icon={<HardHat className="h-5 w-5" />} />
            <MetricTile label="Fleet Utilization" value={<AnimatedCounter value={kpis.avg_equipment_utilization} suffix="%" decimals={1} />} hint={`${kpis.total_equipment} tracked assets`} icon={<Truck className="h-5 w-5" />} />
          </>
        ) : role === 'contractor' ? (
          <>
            <MetricTile label="Assigned Projects" value={<AnimatedCounter value={kpis.total_projects} />} hint={`${kpis.active_projects} active`} accent="forest" icon={<Building2 className="h-5 w-5" />} />
            <MetricTile label="Pending Tasks" value={<AnimatedCounter value={kpis.pending_tasks} />} hint="Open work items" accent="safety" icon={<Clock className="h-5 w-5" />} />
            <MetricTile label="Completed Projects" value={<AnimatedCounter value={kpis.completed_projects} />} hint="Delivered builds" icon={<CheckCircle2 className="h-5 w-5" />} />
            <MetricTile label="Open Issues" value={<AnimatedCounter value={kpis.open_issues} />} hint="Site alerts" icon={<AlertTriangle className="h-5 w-5" />} />
          </>
        ) : (
          <>
            <MetricTile
              label="Active Projects"
              value={<AnimatedCounter value={kpis.active_projects} />}
              hint={`${kpis.total_projects} total • ${kpis.completed_projects} completed • ${kpis.delayed_projects} delayed`}
              accent="forest"
              icon={<Building2 className="h-5 w-5" />}
            />
            <MetricTile
              label="Total Portfolio Budget"
              value={formatCurrency(kpis.total_budget, true)}
              hint={`${kpis.budget_utilization_percent}% utilized (${formatCurrency(kpis.actual_expenditure, true)} spent)`}
              icon={<Wallet className="h-5 w-5" />}
            />
            <MetricTile
              label="AI Overrun Risks"
              value={<AnimatedCounter value={kpis.predicted_overruns} />}
              hint="High/critical ML cost predictions"
              accent="safety"
              icon={<BrainCircuit className="h-5 w-5" />}
            />
            <MetricTile
              label={role === 'super_admin' ? 'Platform Users' : 'Low-Stock Alerts'}
              value={<AnimatedCounter value={role === 'super_admin' ? kpis.users_count : kpis.low_stock_alerts} />}
              hint={
                role === 'super_admin'
                  ? `Across ${kpis.organizations_count} organization(s)`
                  : `${kpis.total_workers} workers • ${kpis.avg_equipment_utilization}% fleet util`
              }
              icon={role === 'super_admin' ? <Users className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
            />
          </>
        )}
      </div>

      {/* Secondary Quick Strip */}
      <div className="grid gap-4 sm:grid-cols-4">
        {[
          { label: 'Workforce Availability', value: `${kpis.available_workers} / ${kpis.total_workers}`, to: '/labour', pct: kpis.total_workers ? (kpis.available_workers / kpis.total_workers) * 100 : 0, color: 'bg-forest' },
          { label: 'Equipment Utilization', value: `${kpis.avg_equipment_utilization}%`, to: '/equipment', pct: kpis.avg_equipment_utilization, color: 'bg-charcoal' },
          { label: 'Budget Utilization', value: `${kpis.budget_utilization_percent}%`, to: '/budgets', pct: kpis.budget_utilization_percent, color: kpis.budget_utilization_percent > 85 ? 'bg-safety' : 'bg-forest' },
          { label: 'Low Stock Ratio', value: `${kpis.low_stock_alerts} / ${kpis.total_materials}`, to: '/inventory', pct: kpis.total_materials ? (kpis.low_stock_alerts / kpis.total_materials) * 100 : 0, color: 'bg-safety' },
        ].map((item) => (
          <Link key={item.label} to={item.to} className="rounded-xl border border-charcoal/10 bg-white p-4 transition-colors hover:border-charcoal/25">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-medium text-charcoal-400">{item.label}</span>
              <span className="font-bold tabular-nums text-charcoal">{item.value}</span>
            </div>
            <ProgressBar value={item.pct} color={item.color} />
          </Link>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-charcoal">Project Progress: Planned vs Actual</h3>
              <p className="text-xs text-charcoal-400">Live completion percentages from database records</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.progress} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E5E2" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#C3CAC5', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="planned" name="Planned %" fill="#A5A7A3" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Actual %" fill="#344B3C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-charcoal">Budget vs Actual Expenditure</h3>
            <p className="text-xs text-charcoal-400">Baseline approved estimates vs recorded expenses</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.budget_vs_actual} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E5E2" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `$${(v / 1e6).toFixed(0)}M`} tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val: number) => formatCurrency(val)} contentStyle={{ borderRadius: 10, borderColor: '#C3CAC5', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="budget" name="Budget" fill="#202522" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Actual Spend" fill="#E97835" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card lg:col-span-2">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-charcoal">Monthly Construction Expenditure</h3>
            <p className="text-xs text-charcoal-400">Aggregated outflow ledger across all active sites</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.monthly_expenses}>
                <defs>
                  <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E97835" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#E97835" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E5E2" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `$${(v / 1e6).toFixed(1)}M`} tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val: number) => formatCurrency(val)} contentStyle={{ borderRadius: 10, borderColor: '#C3CAC5', fontSize: 12 }} />
                <Area type="monotone" dataKey="amount" name="Expenses" stroke="#E97835" strokeWidth={2.5} fill="url(#spendFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-charcoal">Expense Mix by Category</h3>
            <p className="text-xs text-charcoal-400">Share of recorded expenditure</p>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={charts.category_breakdown} dataKey="amount" nameKey="category" innerRadius={48} outerRadius={80} paddingAngle={2}>
                  {charts.category_breakdown.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => formatCurrency(val)} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 3: Material Trends & Resource Utilization */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-charcoal">Material Consumption Trend</h3>
            <p className="text-xs text-charcoal-400">Monthly consumption cost logged in inventory</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={charts.material_trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E5E2" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `$${(v / 1e3).toFixed(0)}K`} tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val: number) => formatCurrency(val)} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Line type="monotone" dataKey="cost" name="Consumption Value" stroke="#344B3C" strokeWidth={2.5} dot={{ r: 4, fill: '#344B3C' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-charcoal">Equipment Utilization (%)</h3>
            <p className="text-xs text-charcoal-400">Assets below 45% flagged as underutilized</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.equipment_utilization} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E5E2" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#202522' }} width={70} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: number) => `${v}%`} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="utilization" radius={[0, 4, 4, 0]}>
                  {charts.equipment_utilization.map((eq, idx) => (
                    <Cell key={idx} fill={eq.utilization < 45 ? '#E97835' : '#344B3C'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Project Delay Analysis Chart */}
      <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
        <div className="mb-4">
          <h3 className="font-display text-base font-bold text-charcoal">Project Delay & Weather Impact Analysis</h3>
          <p className="text-xs text-charcoal-400">Schedule gap (Planned % − Actual %) and manually logged weather-delayed days</p>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={charts.delay_analysis} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E1E5E2" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 10, borderColor: '#C3CAC5', fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="gap" name="Schedule Gap (pts)" fill="#E97835" radius={[4, 4, 0, 0]} />
              <Bar dataKey="weatherDays" name="Weather Delays (days)" fill="#202522" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Panels: Low Stock, Milestones, Recent Alerts */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-charcoal">Material Stock Alerts</h3>
            <Link to="/inventory" className="text-xs font-semibold text-safety-600 hover:underline">Manage</Link>
          </div>
          {low_stock_items.length === 0 ? (
            <p className="py-6 text-center text-xs text-charcoal-400">All materials are above minimum thresholds.</p>
          ) : (
            <div className="space-y-3">
              {low_stock_items.map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg border border-safety-200 bg-safety-50/70 px-3 py-2.5">
                  <div>
                    <div className="text-xs font-bold text-charcoal">{m.name}</div>
                    <div className="text-[11px] text-charcoal-400">Min: {m.minimum} {m.unit}</div>
                  </div>
                  <div className="text-right font-mono text-xs font-bold text-safety-700">
                    {m.available} {m.unit}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-charcoal">Upcoming Milestones</h3>
            <Link to="/projects" className="text-xs font-semibold text-safety-600 hover:underline">All</Link>
          </div>
          <div className="space-y-3">
            {upcoming_milestones.map((ms) => (
              <div key={ms.id} className="flex items-start justify-between gap-2 border-b border-charcoal/5 pb-2.5 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-charcoal">{ms.title}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-charcoal-400">
                    <CalendarClock className="h-3 w-3" /> {ms.project_name} • {formatDate(ms.due_date)}
                  </div>
                </div>
                <StatusBadge status={ms.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-charcoal">Recent Activity & Alerts</h3>
            <Link to="/notifications" className="text-xs font-semibold text-safety-600 hover:underline">History</Link>
          </div>
          <div className="space-y-3">
            {recent_activities.map((act) => (
              <div key={act.id} className="flex items-start gap-2.5 border-b border-charcoal/5 pb-2.5 last:border-0 last:pb-0">
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    act.severity === 'critical' ? 'bg-red-500' : act.severity === 'warning' ? 'bg-safety' : 'bg-forest'
                  }`}
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-charcoal">{act.title}</div>
                  <div className="line-clamp-1 text-[11px] text-charcoal-400">{act.message}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
