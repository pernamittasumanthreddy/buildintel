import React, { useEffect, useState } from 'react';
import { CalendarCheck, DollarSign, HardHat, Plus } from 'lucide-react';
import { Button, Field, MetricTile, Modal, PageHeader, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList, getErrorMessage } from '@/services/api';
import { formatCurrency, formatDate } from '@/utils/format';

export const LabourPage: React.FC = () => {
  const [tab, setTab] = useState<'workers' | 'attendance' | 'wages'>('workers');
  const [workers, setWorkers] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [wages, setWages] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [modal, setModal] = useState(false);
  const [attModal, setAttModal] = useState(false);
  const [attProject, setAttProject] = useState('');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attStatuses, setAttStatuses] = useState<Record<number, string>>({});
  const [payModal, setPayModal] = useState(false);
  const [payForm, setPayForm] = useState({ project: '', period_start: new Date(Date.now() - 86400000 * 30).toISOString().slice(0, 10), period_end: new Date().toISOString().slice(0, 10) });
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ employee_code: '', full_name: '', category: 'Mason', skill_level: 'skilled', daily_wage: 210, phone: '', availability: 'available' });

  const load = async () => {
    const [w, a, g, s, p] = await Promise.all([
      api.get('/labour/workers/'), api.get('/labour/attendance/'),
      api.get('/labour/wages/'), api.get('/labour/workers/summary/'),
      api.get('/projects/'),
    ]);
    const wList = extractList<any>(w.data);
    setWorkers(wList);
    setAttendance(extractList(a.data));
    setWages(extractList(g.data));
    setSummary(s.data);
    const pList = extractList<any>(p.data);
    setProjects(pList);
    if (!attProject && pList.length) {
      setAttProject(String(pList[0].id));
      setPayForm((f) => ({ ...f, project: String(pList[0].id) }));
    }
    setAttStatuses((prev) => {
      const next = { ...prev };
      wList.forEach((worker) => { if (!next[worker.id]) next[worker.id] = 'present'; });
      return next;
    });
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const submitBulkAttendance = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      const entries = workers.map((w) => ({
        labourer: w.id,
        status: attStatuses[w.id] || 'present',
        hours_worked: attStatuses[w.id] === 'half_day' ? 4 : attStatuses[w.id] === 'absent' ? 0 : 8,
        overtime_hours: attStatuses[w.id] === 'overtime' ? 2 : 0,
      }));
      await api.post('/labour/attendance/bulk-mark/', { project: Number(attProject), date: attDate, entries });
      setAttModal(false);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const saveWorker = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try { await api.post('/labour/workers/', form); setModal(false); load(); }
    catch (error) { setErr(getErrorMessage(error)); }
  };

  const submitPayroll = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      await api.post('/labour/wages/generate-payroll/', {
        project: Number(payForm.project),
        period_start: payForm.period_start,
        period_end: payForm.period_end,
      });
      setPayModal(false);
      setTab('wages');
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 03 • Workforce"
        title="Labour Management"
        subtitle="Manage skilled trades, daily attendance, working hours, overtime, project assignments, and wage records."
        actions={
          <>
            <Button variant="secondary" onClick={() => { setErr(''); setPayModal(true); }}><DollarSign className="h-4 w-4" /> Generate Payroll</Button>
            <Button variant="secondary" onClick={() => { setErr(''); setAttModal(true); }}><CalendarCheck className="h-4 w-4" /> Mark Attendance</Button>
            <Button variant="accent" onClick={() => setModal(true)}><Plus className="h-4 w-4" /> Register Worker</Button>
          </>
        }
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
              <tr><th className="px-4 py-3">Worker</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Period</th><th className="px-4 py-3 text-right">Hours</th><th className="px-4 py-3 text-right">Net Wage</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr>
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
                  <td className="px-4 py-3 text-right">
                    {g.payment_status !== 'paid' && (
                      <Button size="sm" variant="secondary" onClick={async () => { await api.post(`/labour/wages/${g.id}/mark-paid/`); load(); }}>
                        Mark Paid
                      </Button>
                    )}
                  </td>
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

      <Modal open={attModal} onClose={() => setAttModal(false)} title="Bulk Mark Daily Attendance">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={submitBulkAttendance} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Project"><select required className={inputCls} value={attProject} onChange={(e) => setAttProject(e.target.value)}>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </select></Field>
            <Field label="Date"><input type="date" required className={inputCls} value={attDate} onChange={(e) => setAttDate(e.target.value)} /></Field>
          </div>
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-charcoal/10 p-3">
            {workers.map((w) => (
              <div key={w.id} className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-charcoal">{w.full_name} <span className="font-normal text-charcoal-400">({w.category})</span></span>
                <select className="rounded border border-charcoal/15 px-2 py-1 text-xs" value={attStatuses[w.id] || 'present'} onChange={(e) => setAttStatuses({ ...attStatuses, [w.id]: e.target.value })}>
                  <option value="present">Present (8h)</option>
                  <option value="overtime">Overtime (+2h)</option>
                  <option value="half_day">Half Day (4h)</option>
                  <option value="absent">Absent (0h)</option>
                </select>
              </div>
            ))}
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setAttModal(false)}>Cancel</Button><Button type="submit" variant="accent">Save Attendance</Button></div>
        </form>
      </Modal>
      <Modal open={payModal} onClose={() => setPayModal(false)} title="Generate Payroll from Attendance" maxWidth="max-w-md">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={submitPayroll} className="space-y-4">
          <Field label="Project"><select required className={inputCls} value={payForm.project} onChange={(e) => setPayForm({ ...payForm, project: e.target.value })}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
          </select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Period Start"><input type="date" required className={inputCls} value={payForm.period_start} onChange={(e) => setPayForm({ ...payForm, period_start: e.target.value })} /></Field>
            <Field label="Period End"><input type="date" required className={inputCls} value={payForm.period_end} onChange={(e) => setPayForm({ ...payForm, period_end: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setPayModal(false)}>Cancel</Button><Button type="submit" variant="accent">Generate Wages</Button></div>
        </form>
      </Modal>
    </div>
  );
};
