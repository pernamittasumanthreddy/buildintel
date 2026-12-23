import React, { useEffect, useState } from 'react';
import { Briefcase, Plus } from 'lucide-react';
import { Button, Field, Modal, PageHeader, ProgressBar, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList } from '@/services/api';
import { formatCurrency, formatDate } from '@/utils/format';

export const ContractorsPage: React.FC = () => {
  const [contractors, setContractors] = useState<any[]>([]);
  const [agreements, setAgreements] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ company_name: '', contact_person: '', specialty: 'Structural', email: '', phone: '', license_number: '' });

  const load = async () => {
    const [c, a] = await Promise.all([api.get('/contractors/profiles/'), api.get('/contractors/agreements/')]);
    setContractors(extractList(c.data));
    setAgreements(extractList(a.data));
  };
  useEffect(() => { load(); }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post('/contractors/profiles/', form);
    setModal(false); load();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 11 • Subcontractors"
        title="Contractor Management"
        subtitle="Manage contractor profiles, active contracts, work completion progress, payments, and performance ratings."
        actions={<Button variant="accent" onClick={() => setModal(true)}><Plus className="h-4 w-4" /> Register Contractor</Button>}
      />

      <div className="grid gap-4 md:grid-cols-3">
        {contractors.map((c) => (
          <div key={c.id} className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-charcoal text-offwhite"><Briefcase className="h-5 w-5" /></div>
              <span className="rounded bg-forest-50 px-2 py-0.5 text-xs font-bold text-forest-700">★ {c.performance_rating}</span>
            </div>
            <h3 className="mt-3 font-display text-base font-bold text-charcoal">{c.company_name}</h3>
            <p className="text-xs text-charcoal-400">{c.specialty} • {c.contact_person}</p>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-charcoal/10 pt-3 text-xs">
              <div><div className="text-charcoal-400">Contract Value</div><div className="font-bold tabular-nums">{formatCurrency(c.total_contract_value, true)}</div></div>
              <div><div className="text-charcoal-400">On-Time Rate</div><div className="font-bold text-forest">{c.on_time_delivery_rate}%</div></div>
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
        <div className="border-b border-charcoal/10 px-5 py-3 font-display text-sm font-bold text-charcoal">Active Agreements</div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase text-charcoal-500">
            <tr><th className="px-4 py-3">Contract #</th><th className="px-4 py-3">Contractor</th><th className="px-4 py-3">Project</th><th className="px-4 py-3 text-right">Est. Value</th><th className="px-4 py-3 text-right">Paid</th><th className="px-4 py-3 w-40">Progress</th><th className="px-4 py-3">Due</th><th className="px-4 py-3">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-charcoal/5">
            {agreements.map((a) => (
              <tr key={a.id} className="hover:bg-offwhite-50">
                <td className="px-4 py-3 font-mono text-xs text-charcoal-500">{a.contract_number}</td>
                <td className="px-4 py-3 font-semibold text-charcoal">{a.contractor_name}</td>
                <td className="px-4 py-3 text-xs text-charcoal-500">{a.project_name}</td>
                <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(a.estimated_value, true)}</td>
                <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatCurrency(a.total_paid, true)}</td>
                <td className="px-4 py-3"><ProgressBar value={Number(a.work_completion_percent)} /><div className="mt-0.5 text-[10px] text-charcoal-400">{a.work_completion_percent}%</div></td>
                <td className="px-4 py-3 text-xs text-charcoal-500">{formatDate(a.end_date)}</td>
                <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Register Contractor">
        <form onSubmit={save} className="space-y-4">
          <Field label="Company Name"><input required className={inputCls} value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Contact Person"><input required className={inputCls} value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} /></Field>
            <Field label="Specialty"><input required className={inputCls} value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} /></Field>
            <Field label="Email"><input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="License #"><input className={inputCls} value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit" variant="accent">Save Contractor</Button></div>
        </form>
      </Modal>
    </div>
  );
};
