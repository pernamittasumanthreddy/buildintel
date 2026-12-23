import React, { useEffect, useState } from 'react';
import { Building2, Shield, Users } from 'lucide-react';
import { Button, MetricTile, PageHeader, StatusBadge } from '@/components/ui';
import { api, extractList } from '@/services/api';
import { formatDate } from '@/utils/format';

export const AdminPage: React.FC = () => {
  const [tab, setTab] = useState<'users' | 'orgs' | 'audit'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);

  const load = async () => {
    const [u, o, a] = await Promise.all([api.get('/auth/users/'), api.get('/organizations/'), api.get('/organizations/audit-logs/')]);
    setUsers(extractList(u.data));
    setOrgs(extractList(o.data));
    setAudits(extractList(a.data));
  };
  useEffect(() => { load(); }, []);

  const toggleUser = async (id: number) => {
    await api.post(`/auth/users/${id}/toggle-active/`);
    load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super Admin Console"
        title="Users, Organizations & Audit Logs"
        subtitle="Manage registered construction companies, user accounts, role permissions, and security audit history."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricTile label="Organizations" value={orgs.length} icon={<Building2 className="h-5 w-5" />} />
        <MetricTile label="Registered Users" value={users.length} accent="forest" icon={<Users className="h-5 w-5" />} />
        <MetricTile label="Audit Events" value={audits.length} accent="safety" icon={<Shield className="h-5 w-5" />} />
      </div>

      <div className="flex gap-2 border-b border-charcoal/10">
        {(['users', 'orgs', 'audit'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`border-b-2 px-4 py-2.5 text-sm font-semibold capitalize ${tab === t ? 'border-safety text-charcoal' : 'border-transparent text-charcoal-400'}`}>
            {t === 'orgs' ? 'Organizations' : t === 'audit' ? 'Audit Logs' : 'Users'}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase text-charcoal-500">
              <tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Organization</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-semibold text-charcoal">{u.full_name}<div className="text-[11px] font-normal text-charcoal-400">{u.email}</div></td>
                  <td className="px-4 py-3 text-xs">{u.role_display}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-500">{u.organization_name}</td>
                  <td className="px-4 py-3"><StatusBadge status={u.is_active ? 'active' : 'warning'} label={u.is_active ? 'Active' : 'Disabled'} /></td>
                  <td className="px-4 py-3 text-right"><Button size="sm" variant="secondary" onClick={() => toggleUser(u.id)}>{u.is_active ? 'Disable' : 'Enable'}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'orgs' && (
        <div className="grid gap-4 md:grid-cols-2">
          {orgs.map((o) => (
            <div key={o.id} className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
              <h3 className="font-display text-base font-bold text-charcoal">{o.name}</h3>
              <p className="text-xs text-charcoal-400">{o.city}, {o.country} • {o.email}</p>
              <div className="mt-4 flex justify-between border-t border-charcoal/10 pt-3 text-xs text-charcoal-600">
                <span><strong>{o.user_count}</strong> users</span>
                <span><strong>{o.project_count}</strong> projects</span>
                <span className="font-mono">{o.currency}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[10px] font-bold uppercase text-charcoal-500">
              <tr><th className="px-4 py-3">Timestamp</th><th className="px-4 py-3">User</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Entity</th><th className="px-4 py-3">Description</th></tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {audits.slice(0, 50).map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2.5 text-charcoal-400">{formatDate(a.created_at)}</td>
                  <td className="px-4 py-2.5 font-medium text-charcoal">{a.user_name}</td>
                  <td className="px-4 py-2.5 font-mono uppercase text-safety-700">{a.action}</td>
                  <td className="px-4 py-2.5 text-charcoal-500">{a.entity_type} #{a.entity_id}</td>
                  <td className="px-4 py-2.5 text-charcoal-600">{a.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
