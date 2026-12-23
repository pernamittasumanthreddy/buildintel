import React, { useEffect, useState } from 'react';
import { HardHat, Plus } from 'lucide-react';
import { Button, Field, MetricTile, Modal, PageHeader, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList, getErrorMessage } from '@/services/api';
import { formatCurrency, formatDate } from '@/utils/format';

export const LabourPage: React.FC = () => {
  const [tab, setTab] = useState<'workers' | 'attendance' | 'wages'>('workers');
  const [workers, setWorkers] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [wages, setWages] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [modal, setModal] = useState(false);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ employee_code: '', full_name: '', category: 'Mason', skill_level: 'skilled', daily_wage: 210, phone: '', availability: 'available' });

  const load = async () => {
    const [w, a, g, s] = await Promise.all([
      api.get('/labour/workers/'), api.get('/labour/attendance/'),
      api.get('/labour/wages/'), api.get('/labour/workers/summary/'),
    ]);
    setWorkers(extractList(w.data));
    setAttendance(extractList(a.data));
    setWages(extractList(g.data));
    setSummary(s.data);
  };
  useEffect(() => { load(); }, []);

  const saveWorker = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try { await api.post('/labour/workers/', form); setModal(false); load(); }
    catch (error) { setErr(getErrorMessage(error)); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 03 • Workforce"
        title="Labour Management"
        subtitle="Manage skilled trades, daily attendance, working hours, overtime, project assignments, and wage records."
        actions={<Button variant="accent" onClick={() => setModal(true)}><Plus className="h-4 w-4" /> Register Worker</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile label="Total Workers" value={summary.total_workers || 0} icon={<HardHat className="h-5 w-5" />} />
        <MetricTile label="Assigned to Sites" value={summary.assigned || 0} accent="forest" />
        <MetricTile label="Available Now" value={summary.available || 0} />
        <MetricTile label="Wage Expenditure" value={formatCurrency(summary.total_wage_expenditure, true)} accent="safety" />
      </div>

      <div className="flex gap-2 border-b border-charcoal/10">
        {(['workers', 'attendance', 'wages'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`border-b-2 px-4 py-2.5 text-sm font-semibold capitalize ${tab === t ? 'border-safety text-charcoal' : 'border-transparent text-charcoal-400'}`}>{t}</button>
        ))}
      </div>

      {tab === 'workers' && (
        <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
              <tr><th className="px-4 py-3">Code</th><th className="px-4 py-3">Worker</th><th className="px-4 py-3">Trade</th><th className="px-4 py-3">Skill</th><th className="px-4 py-3 text-right">Daily Wage</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {workers.map((w) => (
                <tr key={w.id} className="hover:bg-offwhite-50">
                  <td className="px-4 py-3 font-mono text-xs text-charcoal-500">{w.employee_code}</td>
                  <td className="px-4 py-3 font-semibold text-charcoal">{w.full_name}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-600">{w.category}</td>
                  <td className="px-4 py-3 text-xs capitalize text-charcoal-500">{w.skill_level_display}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(w.daily_wage)}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-500">{w.project_name || 'Unassigned'}</td>
                  <td className="px-4 py-3"><StatusBadge status={w.availability} label={w.availability_display} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
              <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Worker</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Hours</th><th className="px-4 py-3 text-right">Overtime</th></tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {attendance.map((a) => (
                <tr key={a.id} className="hover:bg-offwhite-50">
                  <td className="px-4 py-3 text-xs text-charcoal-500">{formatDate(a.date)}</td>
                  <td className="px-4 py-3 font-semibold text-charcoal">{a.labourer_name}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-500">{a.project_name}</td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3 text-right tabular-nums">{a.hours_worked}h</td>
                  <td className="px-4 py-3 text-right tabular-nums text-safety-700">{a.overtime_hours}h</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'wages' && (
        <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
              <tr><th className="px-4 py-3">Worker</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Period</th><th className="px-4 py-3 text-right">Hours</th><th className="px-4 py-3 text-right">Net Wage</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {wages.map((g) => (
                <tr key={g.id} className="hover:bg-offwhite-50">
                  <td className="px-4 py-3 font-semibold text-charcoal">{g.labourer_name}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-500">{g.project_name}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-400">{formatDate(g.period_start)} – {formatDate(g.period_end)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{g.total_hours}h (+{g.overtime_hours} OT)</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">{formatCurrency(g.net_amount)}</td>
                  <td className="px-4 py-3"><StatusBadge status={g.payment_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title="Register Construction Worker">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={saveWorker} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Employee Code"><input required className={inputCls} value={form.employee_code} onChange={(e) => setForm({ ...form, employee_code: e.target.value })} placeholder="WRK-11" /></Field>
            <Field label="Full Name"><input required className={inputCls} value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Trade / Category"><input required className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
            <Field label="Skill Level"><select className={inputCls} value={form.skill_level} onChange={(e) => setForm({ ...form, skill_level: e.target.value })}>
              <option value="unskilled">Unskilled</option><option value="semi_skilled">Semi-Skilled</option><option value="skilled">Skilled</option><option value="master">Master / Foreman</option>
            </select></Field>
            <Field label="Daily Wage ($)"><input type="number" className={inputCls} value={form.daily_wage} onChange={(e) => setForm({ ...form, daily_wage: Number(e.target.value) })} /></Field>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit" variant="accent">Save Worker</Button></div>
        </form>
      </Modal>
    </div>
  );
};
