import React, { useEffect, useState } from 'react';
import { Activity, AlertTriangle, Plus } from 'lucide-react';
import { Button, Field, Modal, PageHeader, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList } from '@/services/api';
import { formatDate } from '@/utils/format';

export const ProgressPage: React.FC = () => {
  const [updates, setUpdates] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [tab, setTab] = useState<'updates' | 'issues'>('updates');
  const [modal, setModal] = useState<'update' | 'issue' | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [projectFilter, setProjectFilter] = useState('');
  const [uForm, setUForm] = useState({ project: '', date: new Date().toISOString().slice(0, 10), summary: '', progress_percent: 55, planned_percent: 55, workers_on_site: 28, weather_condition: 'Clear', weather_delay_hours: 0 });
  const [iForm, setIForm] = useState({ project: '', title: '', description: '', category: 'Safety', severity: 'medium' });

  const load = async () => {
    const params: Record<string, string> = {};
    if (projectFilter) params.project = projectFilter;
    const [u, i, p] = await Promise.all([api.get('/projects/progress-updates/', { params }), api.get('/projects/issues/', { params }), api.get('/projects/')]);
    setUpdates(extractList(u.data));
    setIssues(extractList(i.data));
    setProjects(extractList(p.data));
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [projectFilter]);

  const submitUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (photoFile) {
      const fd = new FormData();
      Object.entries(uForm).forEach(([k, v]) => fd.append(k, String(v)));
      fd.append('photo', photoFile);
      await api.post('/projects/progress-updates/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
    } else {
      await api.post('/projects/progress-updates/', uForm);
    }
    setPhotoFile(null);
    setModal(null); load();
  };
  const submitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/projects/issues/', iForm);
    setModal(null); load();
  };
  const resolveIssue = async (id: number) => {
    await api.patch(`/projects/issues/${id}/`, { status: 'resolved' });
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 09 • Field Logs"
        title="Progress Tracking & Site Issues"
        subtitle="Record daily physical progress, headcount, manually logged weather delays, and site safety/logistics issues."
        actions={
          <>
            <Button variant="secondary" onClick={() => setModal('issue')}><AlertTriangle className="h-4 w-4" /> Report Issue</Button>
            <Button variant="accent" onClick={() => setModal('update')}><Plus className="h-4 w-4" /> Log Progress</Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal/10">
        <div className="flex gap-2">
          <button onClick={() => setTab('updates')} className={`border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === 'updates' ? 'border-safety text-charcoal' : 'border-transparent text-charcoal-400'}`}>Daily Progress Logs ({updates.length})</button>
          <button onClick={() => setTab('issues')} className={`border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === 'issues' ? 'border-safety text-charcoal' : 'border-transparent text-charcoal-400'}`}>Site Issues ({issues.length})</button>
        </div>
        <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className={`${inputCls} mb-2 w-60`}>
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
        </select>
      </div>

      {tab === 'updates' ? (
        <div className="space-y-3">
          {updates.map((u) => (
            <div key={u.id} className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex gap-4">
                  {u.photo && (
                    <img src={u.photo} alt="Site progress" className="h-20 w-24 shrink-0 rounded-lg border border-charcoal/10 object-cover" />
                  )}
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-safety-600">{u.project_name} • {formatDate(u.date)}</div>
                    <p className="mt-1 text-sm font-medium text-charcoal">{u.summary}</p>
                    <div className="mt-2 text-xs text-charcoal-400">Logged by {u.reported_by_name} • {u.workers_on_site} workers • Weather: {u.weather_condition || 'Clear'} ({u.weather_delay_hours}h delay)</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-2xl font-bold tabular-nums text-forest">{Number(u.progress_percent)}%</div>
                  <div className="text-[11px] text-charcoal-400">Planned: {Number(u.planned_percent)}%</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {issues.map((is) => (
            <div key={is.id} className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-400">{is.project_name} • {is.category}</span>
                  <h3 className="mt-1 font-display text-base font-bold text-charcoal">{is.title}</h3>
                </div>
                <div className="flex gap-1.5">
                  <StatusBadge status={is.severity} />
                  <StatusBadge status={is.status} />
                </div>
              </div>
              <p className="mt-2 text-xs text-charcoal-500">{is.description}</p>
              <div className="mt-4 flex items-center justify-between border-t border-charcoal/10 pt-3 text-xs text-charcoal-400">
                <span>By {is.reported_by_name}</span>
                {is.status !== 'resolved' && <Button size="sm" variant="secondary" onClick={() => resolveIssue(is.id)}>Mark Resolved</Button>}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modal === 'update'} onClose={() => setModal(null)} title="Log Daily Project Progress">
        <form onSubmit={submitUpdate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Project"><select required className={inputCls} value={uForm.project} onChange={(e) => setUForm({ ...uForm, project: e.target.value })}><option value="">Select...</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <Field label="Date"><input type="date" required className={inputCls} value={uForm.date} onChange={(e) => setUForm({ ...uForm, date: e.target.value })} /></Field>
          </div>
          <Field label="Summary"><textarea rows={3} required className={inputCls} value={uForm.summary} onChange={(e) => setUForm({ ...uForm, summary: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Actual %"><input type="number" min={0} max={100} className={inputCls} value={uForm.progress_percent} onChange={(e) => setUForm({ ...uForm, progress_percent: Number(e.target.value) })} /></Field>
            <Field label="Planned %"><input type="number" min={0} max={100} className={inputCls} value={uForm.planned_percent} onChange={(e) => setUForm({ ...uForm, planned_percent: Number(e.target.value) })} /></Field>
            <Field label="Workers on Site"><input type="number" className={inputCls} value={uForm.workers_on_site} onChange={(e) => setUForm({ ...uForm, workers_on_site: Number(e.target.value) })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Weather (Manual Entry)"><input className={inputCls} value={uForm.weather_condition} onChange={(e) => setUForm({ ...uForm, weather_condition: e.target.value })} /></Field>
            <Field label="Weather Delay Hours"><input type="number" step="0.5" className={inputCls} value={uForm.weather_delay_hours} onChange={(e) => setUForm({ ...uForm, weather_delay_hours: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Site Photograph (Optional)">
            <input type="file" accept="image/*" onChange={(e) => setPhotoFile(e.target.files?.[0] || null)} className={inputCls} />
          </Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" variant="accent">Submit Update</Button></div>
        </form>
      </Modal>

      <Modal open={modal === 'issue'} onClose={() => setModal(null)} title="Report Site Issue">
        <form onSubmit={submitIssue} className="space-y-4">
          <Field label="Project"><select required className={inputCls} value={iForm.project} onChange={(e) => setIForm({ ...iForm, project: e.target.value })}><option value="">Select...</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
          <Field label="Issue Title"><input required className={inputCls} value={iForm.title} onChange={(e) => setIForm({ ...iForm, title: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Category"><input className={inputCls} value={iForm.category} onChange={(e) => setIForm({ ...iForm, category: e.target.value })} /></Field>
            <Field label="Severity"><select className={inputCls} value={iForm.severity} onChange={(e) => setIForm({ ...iForm, severity: e.target.value })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></Field>
          </div>
          <Field label="Description"><textarea rows={3} required className={inputCls} value={iForm.description} onChange={(e) => setIForm({ ...iForm, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setModal(null)}>Cancel</Button><Button type="submit" variant="accent">Report Issue</Button></div>
        </form>
      </Modal>
    </div>
  );
};
