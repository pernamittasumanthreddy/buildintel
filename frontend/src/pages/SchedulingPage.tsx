import React, { useEffect, useState } from 'react';
import { CalendarRange, Plus } from 'lucide-react';
import { Button, Field, Modal, PageHeader, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList, getErrorMessage } from '@/services/api';
import { formatDate } from '@/utils/format';

export const SchedulingPage: React.FC = () => {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [resched, setResched] = useState<any>(null);
  const [dates, setDates] = useState({ planned_start: '', planned_end: '', progress_percent: 0, status: 'in_progress' });
  const [addOpen, setAddOpen] = useState(false);
  const [err, setErr] = useState('');
  const [newAct, setNewAct] = useState({
    name: '', phase: 'Construction', assigned_team: '', planned_start: new Date().toISOString().slice(0, 10),
    planned_end: '', progress_percent: 0, status: 'not_started', depends_on: '',
  });

  const load = async () => {
    const { data } = await api.get('/scheduling/schedules/');
    setSchedules(extractList(data));
  };
  useEffect(() => { load(); }, []);

  const current = schedules[selectedIdx];
  const activities: any[] = current?.activities || [];

  const minMs = activities.length ? Math.min(...activities.map((a) => new Date(a.planned_start).getTime())) : Date.now();
  const maxMs = activities.length ? Math.max(...activities.map((a) => new Date(a.planned_end).getTime())) : Date.now() + 86400000 * 90;
  const span = Math.max(maxMs - minMs, 86400000 * 30);

  const submitReschedule = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      await api.post(`/scheduling/activities/${resched.id}/reschedule/`, { planned_start: dates.planned_start, planned_end: dates.planned_end });
      await api.patch(`/scheduling/activities/${resched.id}/`, { progress_percent: dates.progress_percent, status: dates.status });
      setResched(null);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const submitAddActivity = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!current) return;
    try {
      await api.post('/scheduling/activities/', {
        ...newAct,
        schedule: current.id,
        depends_on: newAct.depends_on ? Number(newAct.depends_on) : null,
        order: activities.length,
      });
      setAddOpen(false);
      setNewAct({ name: '', phase: 'Construction', assigned_team: '', planned_start: new Date().toISOString().slice(0, 10), planned_end: '', progress_percent: 0, status: 'not_started', depends_on: '' });
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 10 • Gantt Control"
        title="Construction Schedule Management"
        subtitle="Visualize activity timelines, track dependencies, highlight delayed critical-path tasks, and reschedule inline."
        actions={
          current && (
            <Button variant="accent" onClick={() => { setErr(''); setAddOpen(true); }}>
              <Plus className="h-4 w-4" /> Add Activity
            </Button>
          )
        }
      />

      <div className="flex flex-wrap gap-2">
        {schedules.map((s, idx) => (
          <button
            key={s.id}
            onClick={() => setSelectedIdx(idx)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${idx === selectedIdx ? 'border-charcoal bg-charcoal text-offwhite' : 'border-charcoal/15 bg-white text-charcoal hover:bg-offwhite-200'}`}
          >
            {s.project_name}
          </button>
        ))}
      </div>

      {current && (
        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-charcoal/10 pb-3">
            <div className="flex items-center gap-2 font-display text-base font-bold text-charcoal">
              <CalendarRange className="h-4 w-4 text-safety" /> {current.project_name} — Gantt Timeline
            </div>
            <div className="text-xs text-charcoal-400">
              Baseline: {formatDate(current.baseline_start)} → {formatDate(current.baseline_end)}
            </div>
          </div>

          <div className="space-y-4">
            {activities.map((act) => {
              const startPct = ((new Date(act.planned_start).getTime() - minMs) / span) * 100;
              const widthPct = Math.max(((new Date(act.planned_end).getTime() - new Date(act.planned_start).getTime()) / span) * 100, 6);
              const delayed = act.is_delayed || act.status === 'delayed';
              return (
                <div key={act.id} className="grid items-center gap-4 border-b border-charcoal/5 pb-3 last:border-0 md:grid-cols-12">
                  <div className="md:col-span-4">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-charcoal">{act.name}</span>
                      <StatusBadge status={delayed ? 'delayed' : act.status} />
                    </div>
                    <div className="mt-0.5 text-[11px] text-charcoal-400">
                      {act.phase} • {act.assigned_team}
                      {act.depends_on_name ? ` • After: ${act.depends_on_name}` : ''}
                    </div>
                  </div>
                  <div className="md:col-span-6">
                    <div className="relative h-7 rounded-md bg-offwhite-200">
                      <div
                        className={`absolute top-1 bottom-1 overflow-hidden rounded ${delayed ? 'bg-safety/25 ring-1 ring-safety' : 'bg-charcoal/15'}`}
                        style={{ left: `${startPct}%`, width: `${Math.min(widthPct, 100 - startPct)}%` }}
                      >
                        <div
                          className={`h-full ${delayed ? 'bg-safety' : 'bg-forest'}`}
                          style={{ width: `${Math.min(100, Number(act.progress_percent))}%` }}
                        />
                      </div>
                    </div>
                    <div className="mt-1 flex justify-between text-[10px] text-charcoal-400">
                      <span>{formatDate(act.planned_start)}</span>
                      <span className="font-semibold text-charcoal">{Number(act.progress_percent)}%</span>
                      <span>{formatDate(act.planned_end)}</span>
                    </div>
                  </div>
                  <div className="flex justify-end md:col-span-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setErr('');
                        setResched(act);
                        setDates({ planned_start: act.planned_start, planned_end: act.planned_end, progress_percent: Number(act.progress_percent), status: act.status });
                      }}
                    >
                      Update
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Modal open={!!resched} onClose={() => setResched(null)} title={`Update: ${resched?.name || ''}`} maxWidth="max-w-md">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={submitReschedule} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Planned Start"><input type="date" required className={inputCls} value={dates.planned_start} onChange={(e) => setDates({ ...dates, planned_start: e.target.value })} /></Field>
            <Field label="Planned End"><input type="date" required className={inputCls} value={dates.planned_end} onChange={(e) => setDates({ ...dates, planned_end: e.target.value })} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Progress (%)"><input type="number" min={0} max={100} className={inputCls} value={dates.progress_percent} onChange={(e) => setDates({ ...dates, progress_percent: Number(e.target.value) })} /></Field>
            <Field label="Status"><select className={inputCls} value={dates.status} onChange={(e) => setDates({ ...dates, status: e.target.value })}>
              <option value="not_started">Not Started</option><option value="in_progress">In Progress</option><option value="delayed">Delayed</option><option value="completed">Completed</option>
            </select></Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setResched(null)}>Cancel</Button>
            <Button type="submit" variant="accent">Save Activity</Button>
          </div>
        </form>
      </Modal>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Schedule Activity">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={submitAddActivity} className="space-y-4">
          <Field label="Activity Name"><input required className={inputCls} value={newAct.name} onChange={(e) => setNewAct({ ...newAct, name: e.target.value })} placeholder="Exterior Curtain Wall Install" /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Phase"><input className={inputCls} value={newAct.phase} onChange={(e) => setNewAct({ ...newAct, phase: e.target.value })} /></Field>
            <Field label="Assigned Team"><input className={inputCls} value={newAct.assigned_team} onChange={(e) => setNewAct({ ...newAct, assigned_team: e.target.value })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Planned Start"><input type="date" required className={inputCls} value={newAct.planned_start} onChange={(e) => setNewAct({ ...newAct, planned_start: e.target.value })} /></Field>
            <Field label="Planned End"><input type="date" required className={inputCls} value={newAct.planned_end} onChange={(e) => setNewAct({ ...newAct, planned_end: e.target.value })} /></Field>
          </div>
          <Field label="Depends On (Optional)">
            <select className={inputCls} value={newAct.depends_on} onChange={(e) => setNewAct({ ...newAct, depends_on: e.target.value })}>
              <option value="">No dependency</option>
              {activities.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" variant="accent">Create Activity</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
