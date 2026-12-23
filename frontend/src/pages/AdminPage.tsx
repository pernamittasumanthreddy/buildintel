import React, { useEffect, useState } from 'react';
import { Building2, Check, Plus, Settings, Shield, Users } from 'lucide-react';
import { Button, Field, MetricTile, Modal, PageHeader, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList, getErrorMessage } from '@/services/api';
import { formatDate } from '@/utils/format';

export const AdminPage: React.FC = () => {
  const [tab, setTab] = useState<'users' | 'orgs' | 'roles' | 'audit'>('users');
  const [users, setUsers] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [audits, setAudits] = useState<any[]>([]);
  const [orgModal, setOrgModal] = useState(false);
  const [settingsOrg, setSettingsOrg] = useState<any>(null);
  const [settingsForm, setSettingsForm] = useState({
    low_stock_alert_enabled: true,
    budget_overrun_threshold_percent: 10,
    delay_warning_days: 7,
    default_contingency_percent: 8,
    auto_run_ml_predictions: true,
  });
  const [err, setErr] = useState('');
  const [orgForm, setOrgForm] = useState({ name: '', email: '', city: '', country: 'United States', currency: 'USD' });

  const openOrgSettings = async (org: any) => {
    setErr('');
    setSettingsOrg(org);
    const { data } = await api.get(`/organizations/${org.id}/settings/`);
    setSettingsForm({
      low_stock_alert_enabled: !!data.low_stock_alert_enabled,
      budget_overrun_threshold_percent: Number(data.budget_overrun_threshold_percent || 10),
      delay_warning_days: Number(data.delay_warning_days || 7),
      default_contingency_percent: Number(data.default_contingency_percent || 8),
      auto_run_ml_predictions: !!data.auto_run_ml_predictions,
    });
  };

  const saveOrgSettings = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      await api.patch(`/organizations/${settingsOrg.id}/settings/`, settingsForm);
      setSettingsOrg(null);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const load = async () => {
    const [u, o, r, a] = await Promise.all([
      api.get('/auth/users/'),
      api.get('/organizations/'),
      api.get('/auth/roles/'),
      api.get('/organizations/audit-logs/'),
    ]);
    setUsers(extractList(u.data));
    setOrgs(extractList(o.data));
    setRoles(extractList(r.data));
    setAudits(extractList(a.data));
  };
  useEffect(() => { load(); }, []);

  const toggleUser = async (id: number) => {
    await api.post(`/auth/users/${id}/toggle-active/`);
    load();
  };

  const createOrg = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      await api.post('/organizations/', orgForm);
      setOrgModal(false);
      setOrgForm({ name: '', email: '', city: '', country: 'United States', currency: 'USD' });
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const allPermissions = Array.from(new Set(roles.flatMap((r) => r.permissions || []))).sort();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Super Admin Console"
        title="Users, Organizations & Audit Logs"
        subtitle="Manage registered construction companies, user accounts, role permissions, and security audit history."
        actions={<Button variant="accent" onClick={() => { setErr(''); setOrgModal(true); }}><Plus className="h-4 w-4" /> New Organization</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <MetricTile label="Organizations" value={orgs.length} icon={<Building2 className="h-5 w-5" />} />
        <MetricTile label="Registered Users" value={users.length} accent="forest" icon={<Users className="h-5 w-5" />} />
        <MetricTile label="Audit Events" value={audits.length} accent="safety" icon={<Shield className="h-5 w-5" />} />
      </div>

      <div className="flex flex-wrap gap-2 border-b border-charcoal/10">
        {(['users', 'orgs', 'roles', 'audit'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`border-b-2 px-4 py-2.5 text-sm font-semibold capitalize ${tab === t ? 'border-safety text-charcoal' : 'border-transparent text-charcoal-400'}`}>
            {t === 'orgs' ? 'Organizations' : t === 'roles' ? 'Role Matrix' : t === 'audit' ? 'Audit Logs' : 'Users'}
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
              <div className="mt-4 flex items-center justify-between border-t border-charcoal/10 pt-3 text-xs text-charcoal-600">
                <div className="flex gap-3">
                  <span><strong>{o.user_count}</strong> users</span>
                  <span><strong>{o.project_count}</strong> projects</span>
                  <span className="font-mono">{o.currency}</span>
                </div>
                <Button size="sm" variant="secondary" onClick={() => openOrgSettings(o)}>
                  <Settings className="h-3.5 w-3.5" /> Settings
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'roles' && (
        <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[10px] font-bold uppercase text-charcoal-500">
              <tr>
                <th className="px-4 py-3">Permission</th>
                {roles.map((r) => (
                  <th key={r.value} className="px-3 py-3 text-center">{r.label}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {allPermissions.map((perm) => (
                <tr key={perm} className="hover:bg-offwhite-50">
                  <td className="px-4 py-2.5 font-mono text-charcoal">{perm}</td>
                  {roles.map((r) => (
                    <td key={r.value} className="px-3 py-2.5 text-center">
                      {(r.permissions || []).includes(perm) ? (
                        <Check className="mx-auto h-4 w-4 text-forest" />
                      ) : (
                        <span className="text-concrete-light">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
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

      <Modal open={!!settingsOrg} onClose={() => setSettingsOrg(null)} title={`Settings — ${settingsOrg?.name || ''}`} maxWidth="max-w-md">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={saveOrgSettings} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Overrun Alert (%)"><input type="number" step="0.5" className={inputCls} value={settingsForm.budget_overrun_threshold_percent} onChange={(e) => setSettingsForm({ ...settingsForm, budget_overrun_threshold_percent: Number(e.target.value) })} /></Field>
            <Field label="Delay Warning (days)"><input type="number" className={inputCls} value={settingsForm.delay_warning_days} onChange={(e) => setSettingsForm({ ...settingsForm, delay_warning_days: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Default Contingency (%)"><input type="number" step="0.5" className={inputCls} value={settingsForm.default_contingency_percent} onChange={(e) => setSettingsForm({ ...settingsForm, default_contingency_percent: Number(e.target.value) })} /></Field>
          <label className="flex items-center gap-2 text-xs font-medium text-charcoal-600">
            <input type="checkbox" checked={settingsForm.low_stock_alert_enabled} onChange={(e) => setSettingsForm({ ...settingsForm, low_stock_alert_enabled: e.target.checked })} className="accent-safety" />
            Enable automated low-stock alerts
          </label>
          <label className="flex items-center gap-2 text-xs font-medium text-charcoal-600">
            <input type="checkbox" checked={settingsForm.auto_run_ml_predictions} onChange={(e) => setSettingsForm({ ...settingsForm, auto_run_ml_predictions: e.target.checked })} className="accent-safety" />
            Auto-run ML predictions on schedule updates
          </label>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setSettingsOrg(null)}>Cancel</Button><Button type="submit" variant="accent">Save Settings</Button></div>
        </form>
      </Modal>

      <Modal open={orgModal} onClose={() => setOrgModal(false)} title="Create Construction Organization" maxWidth="max-w-md">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={createOrg} className="space-y-4">
          <Field label="Organization Name"><input required className={inputCls} value={orgForm.name} onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })} /></Field>
          <Field label="Email"><input type="email" className={inputCls} value={orgForm.email} onChange={(e) => setOrgForm({ ...orgForm, email: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City"><input className={inputCls} value={orgForm.city} onChange={(e) => setOrgForm({ ...orgForm, city: e.target.value })} /></Field>
            <Field label="Currency"><input className={inputCls} value={orgForm.currency} onChange={(e) => setOrgForm({ ...orgForm, currency: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setOrgModal(false)}>Cancel</Button><Button type="submit" variant="accent">Create Organization</Button></div>
        </form>
      </Modal>
    </div>
  );
};
