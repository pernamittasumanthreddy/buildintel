import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, Building2, Download, Edit3, MapPin, Plus, Search, Trash2 } from 'lucide-react';
import { Button, EmptyState, Field, Modal, PageHeader, ProgressBar, StatusBadge, inputCls } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { api, extractList, getErrorMessage } from '@/services/api';
import { Project } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';

const EMPTY_FORM = {
  code: '', name: '', location: '', city: '', client_name: '',
  project_type: 'commercial', status: 'planning', area_sqft: 25000, floors: 4,
  estimated_duration_days: 300, start_date: new Date().toISOString().slice(0, 10),
  expected_completion_date: '', estimated_budget: 2500000, completion_percent: 0,
  planned_progress_percent: 0, description: '',
};

export const ProjectsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('manage_projects');
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<any>(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const { data } = await api.get('/projects/', { params });
      setProjects(extractList<Project>(data));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditingId(p.id);
    setForm({
      code: p.code, name: p.name, location: p.location, city: p.city, client_name: p.client_name,
      project_type: p.project_type, status: p.status, area_sqft: Number(p.area_sqft), floors: p.floors,
      estimated_duration_days: p.estimated_duration_days, start_date: p.start_date,
      expected_completion_date: p.expected_completion_date, estimated_budget: Number(p.estimated_budget),
      completion_percent: Number(p.completion_percent), planned_progress_percent: Number(p.planned_progress_percent),
      description: p.description,
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await api.patch(`/projects/${editingId}/`, form);
      } else {
        await api.post('/projects/', form);
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (id: number) => {
    await api.post(`/projects/${id}/archive/`);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this project? This soft-deletes the project record.')) return;
    await api.delete(`/projects/${id}/`);
    load();
  };

  const handleExport = async (fmt: 'pdf' | 'csv') => {
    const res = await api.get('/analytics/reports/project-progress/', {
      params: { export_format: fmt },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url;
    a.download = `buildintel_projects.${fmt}`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Module 01 • Portfolio"
        title="Construction Projects"
        subtitle="Create, manage, track milestones, monitor completion percentages, and archive builds across your organization."
        actions={
          <>
            <Button variant="secondary" onClick={() => handleExport('csv')}><Download className="h-4 w-4" /> CSV</Button>
            <Button variant="secondary" onClick={() => handleExport('pdf')}><Download className="h-4 w-4" /> PDF</Button>
            {canEdit && (
              <Button variant="accent" onClick={openCreate}>
                <Plus className="h-4 w-4" /> New Project
              </Button>
            )}
          </>
        }
      />

      {/* Filter bar */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-300" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && load()}
              placeholder="Search code, name, or location..."
              className={`${inputCls} pl-9`}
            />
          </div>
          <Button variant="secondary" onClick={load}>Filter</Button>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={`${inputCls} sm:w-48`}>
          <option value="">All Statuses</option>
          <option value="planning">Planning</option>
          <option value="active">In Progress</option>
          <option value="delayed">Delayed</option>
          <option value="on_hold">On Hold</option>
          <option value="completed">Completed</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-56 animate-pulse rounded-xl bg-white" />)}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<Building2 className="h-6 w-6" />}
          title="No projects found"
          description="Create your first construction project to start tracking budgets, schedules, and AI risk forecasts."
          action={canEdit && <Button variant="accent" onClick={openCreate}><Plus className="h-4 w-4" /> Create Project</Button>}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <div key={p.id} className="flex flex-col justify-between rounded-xl border border-charcoal/10 bg-white p-5 shadow-card transition-all hover:border-charcoal/25 hover:shadow-card-hover">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-safety-600">{p.code}</span>
                    <span className="mx-1.5 text-concrete">•</span>
                    <span className="text-xs font-medium text-charcoal-400">{p.project_type_display}</span>
                  </div>
                  <StatusBadge status={p.status} label={p.status_display} />
                </div>

                <Link to={`/projects/${p.id}`} className="mt-2 block font-display text-lg font-bold text-charcoal transition-colors hover:text-safety-600">
                  {p.name}
                </Link>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-charcoal-400">
                  <MapPin className="h-3.5 w-3.5 shrink-0" /> {p.location}{p.city ? `, ${p.city}` : ''}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg bg-offwhite-100 p-3 text-xs">
                  <div>
                    <div className="text-charcoal-400">Budget</div>
                    <div className="mt-0.5 font-bold tabular-nums text-charcoal">{formatCurrency(p.estimated_budget, true)}</div>
                  </div>
                  <div>
                    <div className="text-charcoal-400">Spent ({p.budget_utilization_percent}%)</div>
                    <div className="mt-0.5 font-bold tabular-nums text-charcoal">{formatCurrency(p.actual_spent, true)}</div>
                  </div>
                  <div>
                    <div className="text-charcoal-400">Area / Floors</div>
                    <div className="mt-0.5 font-semibold text-charcoal">{Number(p.area_sqft).toLocaleString()} sf • {p.floors}F</div>
                  </div>
                  <div>
                    <div className="text-charcoal-400">Target End</div>
                    <div className="mt-0.5 font-semibold text-charcoal">{formatDate(p.expected_completion_date)}</div>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-medium text-charcoal-500">Completion (Planned: {Number(p.planned_progress_percent)}%)</span>
                    <span className="font-bold tabular-nums text-charcoal">{Number(p.completion_percent)}%</span>
                  </div>
                  <ProgressBar
                    value={Number(p.completion_percent)}
                    color={p.status === 'delayed' ? 'bg-safety' : 'bg-forest'}
                  />
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-charcoal/10 pt-3 text-xs text-charcoal-400">
                <span>{p.milestone_count} milestones • {p.open_issue_count} issues</span>
                {canEdit && (
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEdit(p)} className="rounded p-1.5 hover:bg-charcoal/5 hover:text-charcoal" title="Edit">
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => handleArchive(p.id)} className="rounded p-1.5 hover:bg-charcoal/5 hover:text-safety" title="Archive">
                      <Archive className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => handleDelete(p.id)} className="rounded p-1.5 hover:bg-red-50 hover:text-red-600" title="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Project' : 'Create Construction Project'}>
        {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">{error}</div>}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Project Code"><input required className={inputCls} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="BI-201" /></Field>
            <div className="sm:col-span-2"><Field label="Project Name"><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Riverfront Plaza Tower" /></Field></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Location"><input required className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></Field>
            <Field label="City"><input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Type">
              <select className={inputCls} value={form.project_type} onChange={(e) => setForm({ ...form, project_type: e.target.value })}>
                <option value="commercial">Commercial</option>
                <option value="residential">Residential</option>
                <option value="industrial">Industrial</option>
                <option value="infrastructure">Infrastructure</option>
                <option value="mixed_use">Mixed Use</option>
                <option value="healthcare">Healthcare</option>
                <option value="educational">Educational</option>
              </select>
            </Field>
            <Field label="Status">
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="planning">Planning</option>
                <option value="active">In Progress</option>
                <option value="delayed">Delayed</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </Field>
            <Field label="Client Name"><input className={inputCls} value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Start Date"><input type="date" required className={inputCls} value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></Field>
            <Field label="Expected Completion"><input type="date" required className={inputCls} value={form.expected_completion_date} onChange={(e) => setForm({ ...form, expected_completion_date: e.target.value })} /></Field>
            <Field label="Duration (days)"><input type="number" className={inputCls} value={form.estimated_duration_days} onChange={(e) => setForm({ ...form, estimated_duration_days: Number(e.target.value) })} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Estimated Budget ($)"><input type="number" className={inputCls} value={form.estimated_budget} onChange={(e) => setForm({ ...form, estimated_budget: Number(e.target.value) })} /></Field>
            <Field label="Area (sq.ft)"><input type="number" className={inputCls} value={form.area_sqft} onChange={(e) => setForm({ ...form, area_sqft: Number(e.target.value) })} /></Field>
            <Field label="Floors"><input type="number" className={inputCls} value={form.floors} onChange={(e) => setForm({ ...form, floors: Number(e.target.value) })} /></Field>
            <Field label="Completion %"><input type="number" min={0} max={100} className={inputCls} value={form.completion_percent} onChange={(e) => setForm({ ...form, completion_percent: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Description"><textarea rows={3} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="accent" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Project'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
