import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { Button, EmptyState, PageHeader, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList } from '@/services/api';
import { formatDate } from '@/utils/format';

export const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [severityFilter, setSeverityFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const load = async () => {
    const params: Record<string, string> = {};
    if (severityFilter) params.severity = severityFilter;
    if (typeFilter) params.notification_type = typeFilter;
    if (unreadOnly) params.is_read = 'false';
    const { data } = await api.get('/notifications/', { params });
    setItems(extractList(data));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [severityFilter, typeFilter, unreadOnly]);

  const markRead = async (id: number) => {
    await api.post(`/notifications/${id}/mark-read/`);
    load();
  };
  const markAll = async () => {
    await api.post('/notifications/mark-all-read/');
    load();
  };
  const removeItem = async (id: number) => {
    await api.delete(`/notifications/${id}/`);
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 14 • Alerts"
        title="Notifications & Alert History"
        subtitle="Stay informed about low material stock, budget overruns, delays, milestones, equipment maintenance, and contractor deadlines."
        actions={<Button variant="secondary" onClick={markAll}><CheckCheck className="h-4 w-4" /> Mark All Read</Button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className={`${inputCls} w-44`}>
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="warning">Warning</option>
          <option value="info">Info</option>
          <option value="success">Success</option>
        </select>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className={`${inputCls} w-56`}>
          <option value="">All Alert Types</option>
          <option value="low_stock">Low Material Stock</option>
          <option value="budget_overrun">Budget Overrun</option>
          <option value="project_delay">Project Delay</option>
          <option value="milestone_upcoming">Upcoming Milestone</option>
          <option value="equipment_maintenance">Equipment Maintenance</option>
          <option value="contractor_deadline">Contractor Deadline</option>
        </select>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-charcoal/15 bg-white px-3 py-2 text-xs font-semibold text-charcoal-600">
          <input type="checkbox" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} className="rounded border-charcoal/30 accent-safety" />
          Unread only
        </label>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No matching notifications"
          description="You are caught up on alerts matching the selected filters."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div key={n.id} className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border p-5 transition-colors ${n.is_read ? 'border-charcoal/10 bg-white/70' : 'border-safety-200 bg-white shadow-card'}`}>
              <div className="flex items-start gap-3">
                <div className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${n.severity === 'critical' ? 'bg-red-50 text-red-600' : n.severity === 'warning' ? 'bg-safety-50 text-safety-600' : 'bg-forest-50 text-forest-700'}`}>
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-charcoal">{n.title}</span>
                    <StatusBadge status={n.severity} label={n.type_display} />
                    {!n.is_read && <span className="h-2 w-2 rounded-full bg-safety" />}
                  </div>
                  <p className="mt-1 text-xs text-charcoal-500">{n.message}</p>
                  <div className="mt-1.5 text-[11px] text-charcoal-400">{formatDate(n.created_at)}{n.project_name ? ` • ${n.project_name}` : ''}</div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {!n.is_read && <Button size="sm" variant="ghost" onClick={() => markRead(n.id)}>Mark Read</Button>}
                <Button size="sm" variant="ghost" onClick={() => removeItem(n.id)} title="Dismiss"><Trash2 className="h-4 w-4 text-charcoal-400 hover:text-red-600" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
