import React, { useEffect, useState } from 'react';
import { Briefcase, DollarSign, FileSignature, Plus } from 'lucide-react';
import { Button, Field, Modal, PageHeader, ProgressBar, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList, getErrorMessage } from '@/services/api';
import { formatCurrency, formatDate } from '@/utils/format';

export const ContractorsPage: React.FC = () => {
  const [contractors, setContractors] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [agreements, setAgreements] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [agModal, setAgModal] = useState(false);
  const [payModal, setPayModal] = useState<any>(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ company_name: '', contact_person: '', specialty: 'Structural', email: '', phone: '', license_number: '' });
  const [agForm, setAgForm] = useState({ contractor: '', project: '', contract_number: '', scope_of_work: '', estimated_value: 250000, start_date: new Date().toISOString().slice(0, 10), end_date: '' });
  const [payForm, setPayForm] = useState({ amount: 50000, payment_date: new Date().toISOString().slice(0, 10), reference: '', milestone_note: '' });

  const load = async () => {
    const [c, a, p, py] = await Promise.all([
      api.get('/contractors/profiles/'),
      api.get('/contractors/agreements/'),
      api.get('/projects/'),
      api.get('/contractors/payments/'),
    ]);
    const cList = extractList<any>(c.data);
    const pList = extractList<any>(p.data);
    setContractors(cList);
    setAgreements(extractList(a.data));
    setProjects(pList);
    setPayments(extractList(py.data));
    if (!agForm.contractor && cList.length) setAgForm((f) => ({ ...f, contractor: String(cList[0].id) }));
    if (!agForm.project && pList.length) setAgForm((f) => ({ ...f, project: String(pList[0].id) }));
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try { await api.post('/contractors/profiles/', form); setModal(false); load(); }
    catch (error) { setErr(getErrorMessage(error)); }
  };

  const saveAgreement = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      await api.post('/contractors/agreements/', {
        ...agForm,
        contractor: Number(agForm.contractor),
        project: Number(agForm.project),
      });
      setAgModal(false);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const savePayment = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      await api.post('/contractors/payments/', { ...payForm, agreement: payModal.id });
      setPayModal(null);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 11 • Subcontractors"
        title="Contractor Management"
        subtitle="Manage contractor profiles, active contracts, work completion progress, payments, and performance ratings."
        actions={
          <>
            <Button variant="secondary" onClick={() => { setErr(''); setAgModal(true); }}><FileSignature className="h-4 w-4" /> New Agreement</Button>
            <Button variant="accent" onClick={() => { setErr(''); setModal(true); }}><Plus className="h-4 w-4" /> Register Contractor</Button>
          </>
        }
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
            <tr><th className="px-4 py-3">Contract #</th><th className="px-4 py-3">Contractor</th><th className="px-4 py-3">Project</th><th className="px-4 py-3 text-right">Est. Value</th><th className="px-4 py-3 text-right">Paid</th><th className="px-4 py-3 w-40">Progress</th><th className="px-4 py-3">Due</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr>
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
                <td className="px-4 py-3 text-right">
                  <Button size="sm" variant="secondary" onClick={() => { setErr(''); setPayModal(a); }}>
                    <DollarSign className="h-3 w-3" /> Pay
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
        <div className="border-b border-charcoal/10 px-5 py-3 font-display text-sm font-bold text-charcoal">Payment Ledger ({payments.length})</div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase text-charcoal-500">
            <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Contractor</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Reference</th><th className="px-4 py-3">Milestone Note</th><th className="px-4 py-3 text-right">Amount</th></tr>
          </thead>
          <tbody className="divide-y divide-charcoal/5">
            {payments.map((py) => (
              <tr key={py.id} className="hover:bg-offwhite-50">
                <td className="px-4 py-3 text-xs text-charcoal-500">{formatDate(py.payment_date)}</td>
                <td className="px-4 py-3 font-semibold text-charcoal">{py.contractor_name}</td>
                <td className="px-4 py-3 text-xs text-charcoal-500">{py.project_name}</td>
                <td className="px-4 py-3 font-mono text-xs text-charcoal-400">{py.reference || '—'}</td>
                <td className="px-4 py-3 text-xs text-charcoal-500">{py.milestone_note || '—'}</td>
                <td className="px-4 py-3 text-right font-bold tabular-nums text-forest-700">{formatCurrency(py.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title="Register Contractor">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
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

      <Modal open={agModal} onClose={() => setAgModal(false)} title="Create Contractor Agreement">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={saveAgreement} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Contractor"><select required className={inputCls} value={agForm.contractor} onChange={(e) => setAgForm({ ...agForm, contractor: e.target.value })}>
              {contractors.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
            </select></Field>
            <Field label="Project"><select required className={inputCls} value={agForm.project} onChange={(e) => setAgForm({ ...agForm, project: e.target.value })}>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
            </select></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Contract Number"><input required className={inputCls} value={agForm.contract_number} onChange={(e) => setAgForm({ ...agForm, contract_number: e.target.value })} placeholder="CNT-2026-01" /></Field>
            <Field label="Estimated Value ($)"><input type="number" required className={inputCls} value={agForm.estimated_value} onChange={(e) => setAgForm({ ...agForm, estimated_value: Number(e.target.value) })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Start Date"><input type="date" required className={inputCls} value={agForm.start_date} onChange={(e) => setAgForm({ ...agForm, start_date: e.target.value })} /></Field>
            <Field label="End Date"><input type="date" required className={inputCls} value={agForm.end_date} onChange={(e) => setAgForm({ ...agForm, end_date: e.target.value })} /></Field>
          </div>
          <Field label="Scope of Work"><textarea rows={3} required className={inputCls} value={agForm.scope_of_work} onChange={(e) => setAgForm({ ...agForm, scope_of_work: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setAgModal(false)}>Cancel</Button><Button type="submit" variant="accent">Create Agreement</Button></div>
        </form>
      </Modal>

      <Modal open={!!payModal} onClose={() => setPayModal(null)} title={`Record Payment — ${payModal?.contract_number || ''}`} maxWidth="max-w-md">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={savePayment} className="space-y-4">
          <Field label="Amount ($)"><input type="number" step="0.01" required className={inputCls} value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: Number(e.target.value) })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Payment Date"><input type="date" required className={inputCls} value={payForm.payment_date} onChange={(e) => setPayForm({ ...payForm, payment_date: e.target.value })} /></Field>
            <Field label="Reference #"><input className={inputCls} value={payForm.reference} onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })} placeholder="PAY-004" /></Field>
          </div>
          <Field label="Milestone Note"><input className={inputCls} value={payForm.milestone_note} onChange={(e) => setPayForm({ ...payForm, milestone_note: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setPayModal(null)}>Cancel</Button><Button type="submit" variant="accent">Record Payment</Button></div>
        </form>
      </Modal>
    </div>
  );
};
