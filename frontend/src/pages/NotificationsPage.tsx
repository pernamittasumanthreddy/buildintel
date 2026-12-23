import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { Button, PageHeader, StatusBadge } from '@/components/ui';
import { api, extractList } from '@/services/api';
import { formatDate } from '@/utils/format';

export const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const load = async () => {
    const { data } = await api.get('/notifications/');
    setItems(extractList(data));
  };
  useEffect(() => { load(); }, []);

  const markRead = async (id: number) => { await api.post(`/notifications/${id}/mark-read/`); load(); };
  const markAll = async () => { await api.post('/notifications/mark-all-read/'); load(); };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 14 • Alerts"
        title="Notifications & Alert History"
        subtitle="Stay informed about low material stock, budget overruns, delays, milestones, equipment maintenance, and contractor deadlines."
        actions={<Button variant="secondary" onClick={markAll}><CheckCheck className="h-4 w-4" /> Mark All Read</Button>}
      />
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
            {!n.is_read && <Button size="sm" variant="ghost" onClick={() => markRead(n.id)}>Mark Read</Button>}
          </div>
        ))}
      </div>
    </div>
  );
};
