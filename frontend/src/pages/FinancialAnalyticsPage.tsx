import React, { useEffect, useState } from 'react';
import { Briefcase, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button, MetricTile, PageHeader, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList } from '@/services/api';
import { formatCurrency } from '@/utils/format';

const REPORTS = [
  { key: 'project-progress', label: 'Project Progress Report' },
  { key: 'budget', label: 'Budget Utilization Report' },
  { key: 'cost-overrun', label: 'AI Cost Overrun Report' },
  { key: 'material-consumption', label: 'Material Consumption Report' },
  { key: 'labour-attendance', label: 'Labour Attendance Report' },
  { key: 'equipment-utilization', label: 'Equipment Utilization Report' },
  { key: 'contractor-performance', label: 'Contractor Performance Report' },
  { key: 'project-completion', label: 'Project Completion Summary' },
];

export const FinancialAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [projectId, setProjectId] = useState('');
  const [category, setCategory] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [exportMsg, setExportMsg] = useState('');

  const load = async () => {
    const params: Record<string, string> = {};
    if (projectId) params.project = projectId;
    if (category) params.category = category;
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    const [aRes, pRes] = await Promise.all([api.get('/analytics/financial/', { params }), api.get('/projects/')]);
    setData(aRes.data);
    setProjects(extractList(pRes.data));
  };

  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [projectId, category, dateFrom, dateTo]);

  const exportReport = async (reportType: string, fmt: 'pdf' | 'xlsx' | 'csv') => {
    setExportMsg('');
    try {
      const params: Record<string, string> = { export_format: fmt };
      if (projectId) params.project = projectId;
      const res = await api.get(`/analytics/reports/${reportType}/`, { params, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `buildintel_${reportType}.${fmt}`;
      a.click();
      window.URL.revokeObjectURL(url);
      setExportMsg(`Exported buildintel_${reportType}.${fmt}`);
    } catch {
      setExportMsg(`Failed to export ${reportType} (${fmt.toUpperCase()}).`);
    }
  };

  const resetFilters = () => {
    setProjectId('');
    setCategory('');
    setDateFrom('');
    setDateTo('');
  };

  if (!data) return <div className="h-64 animate-pulse rounded-xl bg-white" />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 13 • Financial & Exports"
        title="Financial Analytics & Reports"
        subtitle="Filter expenditure across projects and categories, analyze variance, and export formatted PDF, Excel, or CSV reports."
      />

      <div className="flex flex-wrap items-center gap-3">
        <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className={`${inputCls} w-60`}>
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputCls} w-44`}>
          <option value="">All Categories</option>
          {['material', 'labour', 'equipment', 'transport', 'contractor', 'misc', 'contingency'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="date" aria-label="Start date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={`${inputCls} w-40`} />
        <input type="date" aria-label="End date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={`${inputCls} w-40`} />
        {(projectId || category || dateFrom || dateTo) && (
          <Button size="sm" variant="ghost" onClick={resetFilters}>Clear Filters</Button>
        )}
      </div>

      {exportMsg && (
        <div className="rounded-lg border border-forest-200 bg-forest-50 px-4 py-2 text-xs font-semibold text-forest-700">
          {exportMsg}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile label="Total Budget" value={formatCurrency(data.summary.total_budget, true)} />
        <MetricTile label="Actual Expenditure" value={formatCurrency(data.summary.total_expenditure, true)} hint={`${data.summary.expense_count} ledger items`} />
        <MetricTile label="Remaining Budget" value={formatCurrency(data.summary.remaining_budget, true)} accent="forest" />
        <MetricTile label="Cost Variance" value={formatCurrency(data.summary.cost_variance, true)} accent={data.summary.cost_variance > 0 ? 'safety' : 'forest'} hint={`${data.summary.utilization_percent}% utilization`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <h3 className="mb-4 font-display text-base font-bold text-charcoal">Monthly Spend by Category</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E5E2" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `$${(v / 1e6).toFixed(1)}M`} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="material" stackId="a" fill="#202522" />
                <Bar dataKey="labour" stackId="a" fill="#344B3C" />
                <Bar dataKey="equipment" stackId="a" fill="#E97835" />
                <Bar dataKey="contractor" stackId="a" fill="#A5A7A3" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <h3 className="mb-4 font-display text-base font-bold text-charcoal">Project-Wise Expenditure</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-charcoal/10 text-[10px] font-bold uppercase text-charcoal-400">
                <tr><th className="pb-2">Project</th><th className="pb-2 text-right">Budget</th><th className="pb-2 text-right">Actual</th><th className="pb-2 text-right">Util %</th></tr>
              </thead>
              <tbody className="divide-y divide-charcoal/5">
                {data.by_project.map((p: any) => (
                  <tr key={p.id}>
                    <td className="py-2.5 font-semibold text-charcoal">{p.code} — {p.name}</td>
                    <td className="py-2.5 text-right tabular-nums">{formatCurrency(p.budget, true)}</td>
                    <td className="py-2.5 text-right font-bold tabular-nums">{formatCurrency(p.actual, true)}</td>
                    <td className="py-2.5 text-right"><StatusBadge status={p.utilization > 90 ? 'warning' : 'active'} label={`${p.utilization}%`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Report Center */}
      <div className="rounded-xl border border-charcoal/10 bg-white p-6 shadow-card">
        <div className="mb-4 flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-safety" />
          <h3 className="font-display text-base font-bold text-charcoal">Report Export Center (PDF • Excel • CSV)</h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {REPORTS.map((r) => (
            <div key={r.key} className="flex flex-col justify-between rounded-lg border border-charcoal/10 bg-offwhite-50 p-4">
              <div className="text-xs font-bold text-charcoal">{r.label}</div>
              <div className="mt-3 flex gap-1.5">
                <Button size="sm" variant="primary" onClick={() => exportReport(r.key, 'pdf')}><FileText className="h-3 w-3" /> PDF</Button>
                <Button size="sm" variant="secondary" onClick={() => exportReport(r.key, 'xlsx')}><FileSpreadsheet className="h-3 w-3" /> XLSX</Button>
                <Button size="sm" variant="ghost" onClick={() => exportReport(r.key, 'csv')}><Download className="h-3 w-3" /> CSV</Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
