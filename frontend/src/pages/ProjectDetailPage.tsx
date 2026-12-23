import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  History,
  MapPin,
  Plus,
  Users,
} from 'lucide-react';
import { Button, Field, MetricTile, Modal, PageHeader, ProgressBar, StatusBadge, inputCls } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { api, getErrorMessage } from '@/services/api';
import { formatCurrency, formatDate } from '@/utils/format';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('manage_projects');
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const [msModal, setMsModal] = useState(false);
  const [msForm, setMsForm] = useState({
    title: '',
    description: '',
    due_date: new Date().toISOString().slice(0, 10),
    weight_percent: 10,
    status: 'pending',
  });

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/projects/${id}/`);
      setProject(data);
    } catch (error) {
      setErr(getErrorMessage(error, 'Failed to load project details.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const addMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    await api.post('/projects/milestones/', { ...msForm, project: Number(id) });
    setMsModal(false);
    setMsForm({ title: '', description: '', due_date: new Date().toISOString().slice(0, 10), weight_percent: 10, status: 'pending' });
    load();
  };

  const toggleMilestone = async (ms: any) => {
    const nextStatus = ms.status === 'completed' ? 'in_progress' : 'completed';
    await api.patch(`/projects/milestones/${ms.id}/`, { status: nextStatus });
    load();
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl bg-white" />;
  }

  if (err || !project) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {err || 'Project not found.'}{' '}
        <Link to="/projects" className="font-semibold underline">
          Return to projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal-400 hover:text-charcoal"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Projects
      </Link>

      <PageHeader
        eyebrow={`${project.code} • ${project.project_type_display}`}
        title={project.name}
        subtitle={project.description || `${project.location}${project.city ? `, ${project.city}` : ''}`}
        actions={
          <>
            <StatusBadge status={project.status} label={project.status_display} />
            {canEdit && (
              <Button variant="accent" size="sm" onClick={() => setMsModal(true)}>
                <Plus className="h-4 w-4" /> Add Milestone
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          label="Estimated Budget"
          value={formatCurrency(project.estimated_budget, true)}
          hint={`${project.budget_utilization_percent}% utilized (${formatCurrency(project.actual_spent, true)})`}
        />
        <MetricTile
          label="Physical Completion"
          value={`${Number(project.completion_percent)}%`}
          accent={project.is_delayed ? 'safety' : 'forest'}
          hint={`Planned: ${Number(project.planned_progress_percent)}%`}
        />
        <MetricTile
          label="Target Handover"
          value={formatDate(project.expected_completion_date)}
          hint={`${project.estimated_duration_days} day schedule`}
          icon={<CalendarClock className="h-5 w-5" />}
        />
        <MetricTile
          label="Footprint & Team"
          value={`${Number(project.area_sqft).toLocaleString()} sf`}
          hint={`${project.floors} floors • ${(project.members || []).length} members`}
          icon={<MapPin className="h-5 w-5" />}
        />
      </div>

      <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-charcoal-500">
          <span>Overall Completion vs Baseline Plan</span>
          <span className="tabular-nums text-charcoal">
            {Number(project.completion_percent)}% / {Number(project.planned_progress_percent)}%
          </span>
        </div>
        <ProgressBar
          value={Number(project.completion_percent)}
          color={project.is_delayed ? 'bg-safety' : 'bg-forest'}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Milestones */}
        <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-charcoal">
              <Clock className="h-4 w-4 text-safety" /> Milestones ({(project.milestones || []).length})
            </h3>
          </div>
          {(project.milestones || []).length === 0 ? (
            <p className="py-8 text-center text-xs text-charcoal-400">No milestones recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {project.milestones.map((ms: any) => (
                <div
                  key={ms.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-charcoal/10 bg-offwhite-50 px-4 py-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-charcoal">{ms.title}</span>
                      <StatusBadge status={ms.status} />
                    </div>
                    <div className="mt-0.5 text-xs text-charcoal-400">
                      Due: {formatDate(ms.due_date)} • Weight: {ms.weight_percent}%
                    </div>
                  </div>
                  {canEdit && (
                    <Button size="sm" variant="secondary" onClick={() => toggleMilestone(ms)}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {ms.status === 'completed' ? 'Reopen' : 'Mark Done'}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Team Members & History */}
        <div className="space-y-6">
          <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
            <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-charcoal">
              <Users className="h-4 w-4 text-forest" /> Project Team
            </h3>
            <div className="space-y-2.5">
              {(project.members || []).map((m: any) => (
                <div key={m.id} className="border-b border-charcoal/5 pb-2 text-xs last:border-0 last:pb-0">
                  <div className="font-semibold text-charcoal">{m.user_name}</div>
                  <div className="text-charcoal-400">{m.role_on_project} • {m.user_role}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
            <h3 className="mb-3 flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-charcoal">
              <History className="h-4 w-4 text-safety" /> Recent History
            </h3>
            <div className="space-y-2.5">
              {(project.history || []).slice(0, 6).map((h: any) => (
                <div key={h.id} className="border-b border-charcoal/5 pb-2 text-xs last:border-0 last:pb-0">
                  <div className="font-medium text-charcoal">{h.description}</div>
                  <div className="text-[11px] text-charcoal-400">
                    {h.actor_name} • {formatDate(h.created_at)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Modal open={msModal} onClose={() => setMsModal(false)} title="Add Project Milestone" maxWidth="max-w-md">
        <form onSubmit={addMilestone} className="space-y-4">
          <Field label="Milestone Title">
            <input required className={inputCls} value={msForm.title} onChange={(e) => setMsForm({ ...msForm, title: e.target.value })} placeholder="Roof Slab Casting" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Due Date">
              <input type="date" required className={inputCls} value={msForm.due_date} onChange={(e) => setMsForm({ ...msForm, due_date: e.target.value })} />
            </Field>
            <Field label="Weight (%)">
              <input type="number" min={1} max={100} className={inputCls} value={msForm.weight_percent} onChange={(e) => setMsForm({ ...msForm, weight_percent: Number(e.target.value) })} />
            </Field>
          </div>
          <Field label="Description">
            <textarea rows={2} className={inputCls} value={msForm.description} onChange={(e) => setMsForm({ ...msForm, description: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setMsModal(false)}>Cancel</Button>
            <Button type="submit" variant="accent">Create Milestone</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
