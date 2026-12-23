import React, { useEffect, useState } from 'react';
import { Edit3, Plus, Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button, Field, MetricTile, Modal, PageHeader, ProgressBar, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList, getErrorMessage } from '@/services/api';
import { formatCurrency, formatDate } from '@/utils/format';

export const BudgetsPage: React.FC = () => {
  const [budgets, setBudgets] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [expModal, setExpModal] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [budgetForm, setBudgetForm] = useState({
    material_estimated: 0, labour_estimated: 0, equipment_estimated: 0,
    transport_estimated: 0, contractor_estimated: 0, misc_estimated: 0,
    contingency_estimated: 0, notes: '',
  });
  const [err, setErr] = useState('');
  const [expForm, setExpForm] = useState({ project: '', category: 'material', title: '', amount: 5000, expense_date: new Date().toISOString().slice(0, 10), vendor: '', invoice_number: '' });

  const load = async () => {
    const [b, e, p] = await Promise.all([api.get('/budgets/estimates/'), api.get('/budgets/expenses/'), api.get('/projects/')]);
    const bList = extractList<any>(b.data);
    setBudgets(bList);
    setExpenses(extractList(e.data));
    setProjects(extractList(p.data));
    if (!selectedId && bList.length) setSelectedId(bList[0].id);
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const selected = budgets.find((b) => b.id === selectedId) || budgets[0];

  const openEditBudget = () => {
    if (!selected) return;
    setErr('');
    setBudgetForm({
      material_estimated: Number(selected.material_estimated),
      labour_estimated: Number(selected.labour_estimated),
      equipment_estimated: Number(selected.equipment_estimated),
      transport_estimated: Number(selected.transport_estimated),
      contractor_estimated: Number(selected.contractor_estimated),
      misc_estimated: Number(selected.misc_estimated),
      contingency_estimated: Number(selected.contingency_estimated),
      notes: selected.notes || '',
    });
    setEditModal(true);
  };

  const saveBudget = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try {
      await api.patch(`/budgets/estimates/${selected.id}/`, budgetForm);
      setEditModal(false);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    try { await api.post('/budgets/expenses/', expForm); setExpModal(false); load(); }
    catch (error) { setErr(getErrorMessage(error)); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 05 • Cost Controls"
        title="Budget Estimation & Expenses"
        subtitle="Compare initial budgets against live expenditure across material, labour, equipment, transport, contractor, misc, and contingency lines."
        actions={
          <>
            {selected && (
              <Button variant="secondary" onClick={openEditBudget}><Edit3 className="h-4 w-4" /> Edit Estimate</Button>
            )}
            <Button variant="accent" onClick={() => setExpModal(true)}><Plus className="h-4 w-4" /> Log Expense</Button>
          </>
        }
      />

      {/* Project Budget Selector */}
      <div className="flex flex-wrap gap-2">
        {budgets.map((b) => (
          <button
            key={b.id}
            onClick={() => setSelectedId(b.id)}
            className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${selected?.id === b.id ? 'border-charcoal bg-charcoal text-offwhite' : 'border-charcoal/15 bg-white text-charcoal hover:bg-offwhite-200'}`}
          >
            {b.project_code} — {b.project_name}
          </button>
        ))}
      </div>

      {selected && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <MetricTile label="Initial Budget" value={formatCurrency(selected.initial_budget, true)} icon={<Wallet className="h-5 w-5" />} />
            <MetricTile label="Current Expenditure" value={formatCurrency(selected.current_expenditure, true)} hint={`${selected.utilization_percent}% utilized`} />
            <MetricTile label="Est. Final Cost" value={formatCurrency(selected.estimated_final_cost, true)} accent={selected.cost_variance > 0 ? 'safety' : 'forest'} hint={`Variance: ${selected.cost_variance > 0 ? '+' : ''}${formatCurrency(selected.cost_variance, true)}`} />
            <MetricTile label="Remaining Budget" value={formatCurrency(selected.remaining_budget, true)} accent="forest" />
          </div>

          <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-charcoal">Category Breakdown: Estimated vs Actual ({selected.project_name})</h3>
              <span className="text-xs font-semibold text-charcoal-400">Progress: {selected.completion_percent}%</span>
            </div>
            <div className="mb-5"><ProgressBar value={selected.utilization_percent} color={selected.utilization_percent > 90 ? 'bg-safety' : 'bg-forest'} /></div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={selected.category_comparison || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E1E5E2" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                  <YAxis tickFormatter={(v) => `$${(v / 1e6).toFixed(1)}M`} tick={{ fontSize: 11, fill: '#5E625D' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="estimated" name="Estimated" fill="#202522" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="actual" name="Actual Spend" fill="#E97835" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
        <div className="border-b border-charcoal/10 px-5 py-3 font-display text-sm font-bold text-charcoal">Recent Expense Ledger</div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
            <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Description</th><th className="px-4 py-3">Invoice</th><th className="px-4 py-3 text-right">Amount</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-charcoal/5">
            {expenses.slice(0, 20).map((ex) => (
              <tr key={ex.id} className="hover:bg-offwhite-50">
                <td className="px-4 py-3 text-xs text-charcoal-500">{formatDate(ex.expense_date)}</td>
                <td className="px-4 py-3 text-xs font-medium text-charcoal">{ex.project_name}</td>
                <td className="px-4 py-3 text-xs capitalize text-charcoal-500">{ex.category_display}</td>
                <td className="px-4 py-3 text-xs text-charcoal">{ex.title}<div className="text-[11px] text-charcoal-400">{ex.vendor}</div></td>
                <td className="px-4 py-3 font-mono text-xs text-charcoal-400">{ex.invoice_number || '—'}</td>
                <td className="px-4 py-3 text-right font-bold tabular-nums">{formatCurrency(ex.amount)}</td>
                <td className="px-4 py-3"><StatusBadge status={ex.is_approved ? 'active' : 'warning'} label={ex.is_approved ? 'Approved' : 'Pending'} /></td>
                <td className="px-4 py-3 text-right">
                  <Button size="sm" variant="ghost" onClick={async () => { await api.patch(`/budgets/expenses/${ex.id}/`, { is_approved: !ex.is_approved }); load(); }}>
                    {ex.is_approved ? 'Flag' : 'Approve'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={expModal} onClose={() => setExpModal(false)} title="Record Project Expense">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={addExpense} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Project"><select required className={inputCls} value={expForm.project} onChange={(e) => setExpForm({ ...expForm, project: e.target.value })}>
              <option value="">Select project...</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></Field>
            <Field label="Category"><select className={inputCls} value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
              {['material', 'labour', 'equipment', 'transport', 'contractor', 'misc', 'contingency'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select></Field>
          </div>
          <Field label="Title"><input required className={inputCls} value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} /></Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Amount ($)"><input type="number" step="0.01" required className={inputCls} value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: Number(e.target.value) })} /></Field>
            <Field label="Date"><input type="date" required className={inputCls} value={expForm.expense_date} onChange={(e) => setExpForm({ ...expForm, expense_date: e.target.value })} /></Field>
            <Field label="Invoice #"><input className={inputCls} value={expForm.invoice_number} onChange={(e) => setExpForm({ ...expForm, invoice_number: e.target.value })} /></Field>
          </div>
          <Field label="Vendor"><input className={inputCls} value={expForm.vendor} onChange={(e) => setExpForm({ ...expForm, vendor: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setExpModal(false)}>Cancel</Button><Button type="submit" variant="accent">Save Expense</Button></div>
        </form>
      </Modal>

      <Modal open={editModal} onClose={() => setEditModal(false)} title={`Edit Budget — ${selected?.project_name || ''}`}>
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={saveBudget} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Materials ($)"><input type="number" className={inputCls} value={budgetForm.material_estimated} onChange={(e) => setBudgetForm({ ...budgetForm, material_estimated: Number(e.target.value) })} /></Field>
            <Field label="Labour ($)"><input type="number" className={inputCls} value={budgetForm.labour_estimated} onChange={(e) => setBudgetForm({ ...budgetForm, labour_estimated: Number(e.target.value) })} /></Field>
            <Field label="Equipment ($)"><input type="number" className={inputCls} value={budgetForm.equipment_estimated} onChange={(e) => setBudgetForm({ ...budgetForm, equipment_estimated: Number(e.target.value) })} /></Field>
            <Field label="Transportation ($)"><input type="number" className={inputCls} value={budgetForm.transport_estimated} onChange={(e) => setBudgetForm({ ...budgetForm, transport_estimated: Number(e.target.value) })} /></Field>
            <Field label="Contractors ($)"><input type="number" className={inputCls} value={budgetForm.contractor_estimated} onChange={(e) => setBudgetForm({ ...budgetForm, contractor_estimated: Number(e.target.value) })} /></Field>
            <Field label="Miscellaneous ($)"><input type="number" className={inputCls} value={budgetForm.misc_estimated} onChange={(e) => setBudgetForm({ ...budgetForm, misc_estimated: Number(e.target.value) })} /></Field>
            <Field label="Contingency ($)"><input type="number" className={inputCls} value={budgetForm.contingency_estimated} onChange={(e) => setBudgetForm({ ...budgetForm, contingency_estimated: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Notes"><textarea rows={2} className={inputCls} value={budgetForm.notes} onChange={(e) => setBudgetForm({ ...budgetForm, notes: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setEditModal(false)}>Cancel</Button><Button type="submit" variant="accent">Update Estimate</Button></div>
        </form>
      </Modal>
    </div>
  );
};
