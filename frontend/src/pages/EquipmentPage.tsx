import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRightLeft, CheckCircle2, Plus, Truck, Wrench } from 'lucide-react';
import { Button, Field, MetricTile, Modal, PageHeader, ProgressBar, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList, getErrorMessage } from '@/services/api';
import { formatCurrency, formatDate } from '@/utils/format';

export const EquipmentPage: React.FC = () => {
  const [assets, setAssets] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [maintenance, setMaintenance] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [modal, setModal] = useState(false);
  const [maintModal, setMaintModal] = useState(false);
  const [maintForm, setMaintForm] = useState({ equipment: '', maintenance_type: 'preventive', scheduled_date: new Date().toISOString().slice(0, 10), cost: 1200, technician: '', description: '' });
  const [assignModal, setAssignModal] = useState<any>(null);
  const [assignForm, setAssignForm] = useState({ project: '', assigned_from: new Date().toISOString().slice(0, 10), hours_used: 40, notes: '' });
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ asset_code: '', name: '', category: 'Excavator', manufacturer: '', status: 'available', daily_rental_rate: 750, operating_cost_per_hour: 95, utilization_percent: 65 });

  const load = async () => {
    const [a, m, s, p] = await Promise.all([
      api.get('/equipment/assets/'), api.get('/equipment/maintenance/'), api.get('/equipment/assets/summary/'), api.get('/projects/'),
    ]);
    setAssets(extractList(a.data));
    setMaintenance(extractList(m.data));
    setSummary(s.data);
    const pList = extractList<any>(p.data);
    setProjects(pList);
    if (!assignForm.project && pList.length) setAssignForm((f) => ({ ...f, project: String(pList[0].id) }));
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const saveAsset = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try { await api.post('/equipment/assets/', form); setModal(false); load(); }
    catch (error) { setErr(getErrorMessage(error)); }
  };

  const assignAsset = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      await api.post('/equipment/assignments/', {
        equipment: assignModal.id,
        project: Number(assignForm.project),
        assigned_from: assignForm.assigned_from,
        hours_used: assignForm.hours_used,
        notes: assignForm.notes,
      });
      setAssignModal(null);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const toggleMaintenance = async (rec: any) => {
    await api.patch(`/equipment/maintenance/${rec.id}/`, {
      is_completed: !rec.is_completed,
      completed_date: !rec.is_completed ? new Date().toISOString().slice(0, 10) : null,
    });
    load();
  };

  const saveMaint = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      await api.post('/equipment/maintenance/', { ...maintForm, equipment: Number(maintForm.equipment) });
      setMaintModal(false);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 04 • Fleet"
        title="Equipment Allocation"
        subtitle="Monitor crane, excavator, loader, and mixer assignments, utilization percentages, operating costs, and maintenance schedules."
        actions={
          <>
            <Button variant="secondary" onClick={() => { setErr(''); setMaintModal(true); }}><Wrench className="h-4 w-4" /> Schedule Service</Button>
            <Button variant="accent" onClick={() => setModal(true)}><Plus className="h-4 w-4" /> Register Equipment</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile label="Total Assets" value={summary.total_equipment || 0} icon={<Truck className="h-5 w-5" />} />
        <MetricTile label="Avg Utilization" value={`${summary.avg_utilization_percent || 0}%`} accent="forest" />
        <MetricTile label="Underutilized" value={summary.underutilized || 0} accent="safety" hint="In use below 45% threshold" icon={<AlertTriangle className="h-5 w-5" />} />
        <MetricTile label="In Maintenance" value={summary.maintenance || 0} icon={<Wrench className="h-5 w-5" />} />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {assets.map((eq) => (
          <div key={eq.id} className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
            <div className="flex items-start justify-between">
              <span className="font-mono text-xs font-bold text-safety-600">{eq.asset_code}</span>
              <StatusBadge status={eq.status} label={eq.status_display} />
            </div>
            <h3 className="mt-2 font-display text-base font-bold text-charcoal">{eq.name}</h3>
            <p className="text-xs text-charcoal-400">{eq.category} • {eq.manufacturer || 'Standard Fleet'}</p>

            <div className="mt-4">
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-charcoal-500">Utilization {eq.is_underutilized && <strong className="text-safety-600">(Underutilized)</strong>}</span>
                <span className="font-bold tabular-nums">{eq.utilization_percent}%</span>
              </div>
              <ProgressBar value={Number(eq.utilization_percent)} color={Number(eq.utilization_percent) < 45 ? 'bg-safety' : 'bg-forest'} />
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-charcoal/10 pt-3 text-xs">
              <div><span className="text-charcoal-400">Daily Rate:</span> <strong className="tabular-nums">{formatCurrency(eq.daily_rental_rate)}</strong></div>
              <div><span className="text-charcoal-400">Op Cost:</span> <strong className="tabular-nums">{formatCurrency(eq.operating_cost_per_hour)}/h</strong></div>
              <div><span className="text-charcoal-400">Logged:</span> <strong>{eq.total_hours_logged}h</strong></div>
              <div><span className="text-charcoal-400">Downtime:</span> <strong className="text-safety-700">{eq.downtime_hours}h</strong></div>
            </div>

            <div className="mt-3 flex justify-end border-t border-charcoal/5 pt-2.5">
              <Button size="sm" variant="secondary" onClick={() => { setErr(''); setAssignModal(eq); }}>
                <ArrowRightLeft className="h-3.5 w-3.5" /> Assign to Project
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
        <h3 className="mb-4 font-display text-base font-bold text-charcoal">Scheduled Maintenance</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
              <tr><th className="pb-2">Equipment</th><th className="pb-2">Type</th><th className="pb-2">Scheduled</th><th className="pb-2 text-right">Est. Cost</th><th className="pb-2">Technician</th><th className="pb-2">Status</th><th className="pb-2 text-right">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {maintenance.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 font-semibold text-charcoal">{m.equipment_name}</td>
                  <td className="py-2.5 text-xs capitalize text-charcoal-500">{m.maintenance_type}</td>
                  <td className="py-2.5 text-xs text-charcoal-500">{formatDate(m.scheduled_date)}</td>
                  <td className="py-2.5 text-right tabular-nums">{formatCurrency(m.cost)}</td>
                  <td className="py-2.5 text-xs text-charcoal-500">{m.technician}</td>
                  <td className="py-2.5"><StatusBadge status={m.is_completed ? 'completed' : 'warning'} label={m.is_completed ? 'Completed' : 'Scheduled'} /></td>
                  <td className="py-2.5 text-right">
                    <Button size="sm" variant="ghost" onClick={() => toggleMaintenance(m)}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> {m.is_completed ? 'Reopen' : 'Complete'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!assignModal} onClose={() => setAssignModal(null)} title={`Assign ${assignModal?.name || ''}`} maxWidth="max-w-md">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={assignAsset} className="space-y-4">
          <Field label="Target Project"><select required className={inputCls} value={assignForm.project} onChange={(e) => setAssignForm({ ...assignForm, project: e.target.value })}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
          </select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date"><input type="date" required className={inputCls} value={assignForm.assigned_from} onChange={(e) => setAssignForm({ ...assignForm, assigned_from: e.target.value })} /></Field>
            <Field label="Planned Hours"><input type="number" className={inputCls} value={assignForm.hours_used} onChange={(e) => setAssignForm({ ...assignForm, hours_used: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Notes"><textarea rows={2} className={inputCls} value={assignForm.notes} onChange={(e) => setAssignForm({ ...assignForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setAssignModal(null)}>Cancel</Button><Button type="submit" variant="accent">Assign Asset</Button></div>
        </form>
      </Modal>

      <Modal open={modal} onClose={() => setModal(false)} title="Register Equipment Asset">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={saveAsset} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Asset Code"><input required className={inputCls} value={form.asset_code} onChange={(e) => setForm({ ...form, asset_code: e.target.value })} placeholder="EQ-EX-09" /></Field>
            <Field label="Equipment Name"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Category"><input className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} /></Field>
            <Field label="Daily Rental ($)"><input type="number" className={inputCls} value={form.daily_rental_rate} onChange={(e) => setForm({ ...form, daily_rental_rate: Number(e.target.value) })} /></Field>
            <Field label="Utilization %"><input type="number" className={inputCls} value={form.utilization_percent} onChange={(e) => setForm({ ...form, utilization_percent: Number(e.target.value) })} /></Field>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit" variant="accent">Save Asset</Button></div>
        </form>
      </Modal>
      <Modal open={maintModal} onClose={() => setMaintModal(false)} title="Schedule Equipment Maintenance" maxWidth="max-w-md">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={saveMaint} className="space-y-4">
          <Field label="Equipment"><select required className={inputCls} value={maintForm.equipment} onChange={(e) => setMaintForm({ ...maintForm, equipment: e.target.value })}>
            <option value="">Select asset...</option>
            {assets.map((eq) => <option key={eq.id} value={eq.id}>{eq.asset_code} — {eq.name}</option>)}
          </select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type"><select className={inputCls} value={maintForm.maintenance_type} onChange={(e) => setMaintForm({ ...maintForm, maintenance_type: e.target.value })}>
              <option value="preventive">Preventive</option><option value="repair">Repair</option><option value="inspection">Inspection</option>
            </select></Field>
            <Field label="Scheduled Date"><input type="date" required className={inputCls} value={maintForm.scheduled_date} onChange={(e) => setMaintForm({ ...maintForm, scheduled_date: e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Est. Cost ($)"><input type="number" className={inputCls} value={maintForm.cost} onChange={(e) => setMaintForm({ ...maintForm, cost: Number(e.target.value) })} /></Field>
            <Field label="Technician"><input className={inputCls} value={maintForm.technician} onChange={(e) => setMaintForm({ ...maintForm, technician: e.target.value })} /></Field>
          </div>
          <Field label="Description"><textarea rows={2} className={inputCls} value={maintForm.description} onChange={(e) => setMaintForm({ ...maintForm, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setMaintModal(false)}>Cancel</Button><Button type="submit" variant="accent">Schedule</Button></div>
        </form>
      </Modal>
    </div>
  );
};
