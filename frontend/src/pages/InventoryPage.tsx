import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Package, Plus, Search, Truck } from 'lucide-react';
import { Button, Field, MetricTile, Modal, PageHeader, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList, getErrorMessage } from '@/services/api';
import { formatCurrency, formatDate } from '@/utils/format';

export const InventoryPage: React.FC = () => {
  const [tab, setTab] = useState<'materials' | 'reorders' | 'transactions' | 'suppliers'>('materials');
  const [materials, setMaterials] = useState<any[]>([]);
  const [reorders, setReorders] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [matModal, setMatModal] = useState(false);
  const [txModal, setTxModal] = useState(false);
  const [supModal, setSupModal] = useState(false);
  const [matSearch, setMatSearch] = useState('');
  const [matCategory, setMatCategory] = useState('');
  const [err, setErr] = useState('');

  const [matForm, setMatForm] = useState({ name: '', sku: '', category: 'cement', unit: 'bags', unit_price: 10, available_quantity: 500, minimum_stock_level: 150, warehouse_location: '' });
  const [supForm, setSupForm] = useState({ name: '', contact_person: '', email: '', phone: '', material_categories: '', rating: 4.5 });
  const [txForm, setTxForm] = useState({ material: '', project: '', supplier: '', transaction_type: 'purchase', quantity: 100, transaction_date: new Date().toISOString().slice(0, 10), reference_number: '', notes: '' });

  const load = async () => {
    const [mRes, rRes, tRes, sRes, sumRes, pRes] = await Promise.all([
      api.get('/inventory/materials/'),
      api.get('/inventory/materials/reorder-suggestions/'),
      api.get('/inventory/transactions/'),
      api.get('/inventory/suppliers/'),
      api.get('/inventory/materials/summary/'),
      api.get('/projects/'),
    ]);
    setMaterials(extractList(mRes.data));
    setReorders(extractList(rRes.data));
    setTransactions(extractList(tRes.data));
    setSuppliers(extractList(sRes.data));
    setSummary(sumRes.data);
    setProjects(extractList(pRes.data));
  };

  useEffect(() => { load(); }, []);

  const submitMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/inventory/materials/', matForm);
      setMatModal(false);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const submitTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/inventory/transactions/', {
        ...txForm,
        project: txForm.project || null,
        supplier: txForm.supplier || null,
      });
      setTxModal(false);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const submitSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    try {
      await api.post('/inventory/suppliers/', supForm);
      setSupModal(false);
      setSupForm({ name: '', contact_person: '', email: '', phone: '', material_categories: '', rating: 4.5 });
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const filteredMaterials = materials.filter((m) => {
    const matchesCat = !matCategory || m.category === matCategory;
    const q = matSearch.trim().toLowerCase();
    const matchesQ = !q || m.name.toLowerCase().includes(q) || m.sku.toLowerCase().includes(q);
    return matchesCat && matchesQ;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 02 • Inventory"
        title="Construction Materials & Stock"
        subtitle="Track cement, steel, sand, bricks, aggregates, stock movements, supplier purchases, and automated low-stock alerts."
        actions={
          <>
            <Button variant="secondary" onClick={() => { setErr(''); setSupModal(true); }}>Add Supplier</Button>
            <Button variant="secondary" onClick={() => { setErr(''); setTxModal(true); }}>Record Movement</Button>
            <Button variant="accent" onClick={() => { setErr(''); setMatModal(true); }}><Plus className="h-4 w-4" /> Add Material</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile label="Total Materials" value={summary.total_materials || 0} icon={<Package className="h-5 w-5" />} />
        <MetricTile label="Low Stock Alerts" value={summary.low_stock_count || 0} accent="safety" hint="Requires reorder review" icon={<AlertTriangle className="h-5 w-5" />} />
        <MetricTile label="Inventory Value" value={formatCurrency(summary.total_inventory_value, true)} accent="forest" />
        <MetricTile label="Purchase Spend" value={formatCurrency(summary.total_purchase_spend, true)} icon={<Truck className="h-5 w-5" />} />
      </div>

      <div className="flex gap-2 border-b border-charcoal/10">
        {(['materials', 'reorders', 'transactions', 'suppliers'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`border-b-2 px-4 py-2.5 text-sm font-semibold capitalize transition-colors ${tab === t ? 'border-safety text-charcoal' : 'border-transparent text-charcoal-400 hover:text-charcoal'}`}
          >
            {t === 'reorders' ? `Reorder Suggestions (${reorders.length})` : t}
          </button>
        ))}
      </div>

      {tab === 'reorders' && (
        <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
              <tr>
                <th className="px-4 py-3">SKU</th><th className="px-4 py-3">Material</th>
                <th className="px-4 py-3 text-right">Available</th><th className="px-4 py-3 text-right">Min Level</th>
                <th className="px-4 py-3 text-right">Shortfall</th><th className="px-4 py-3 text-right">Suggested PO</th>
                <th className="px-4 py-3 text-right">Est. Cost</th><th className="px-4 py-3">Supplier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {reorders.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-8 text-center text-xs text-charcoal-400">All materials are stocked above minimum thresholds.</td></tr>
              ) : reorders.map((r) => (
                <tr key={r.id} className="hover:bg-offwhite-50">
                  <td className="px-4 py-3 font-mono text-xs text-charcoal-500">{r.sku}</td>
                  <td className="px-4 py-3 font-semibold text-charcoal">{r.name}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-safety-700">{r.available_quantity} {r.unit}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-charcoal-400">{r.minimum_stock_level}</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-safety-700">{r.shortfall}</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums text-forest-700">{r.suggested_reorder_qty} {r.unit}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatCurrency(r.estimated_cost)}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-500">{r.supplier_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'materials' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-300" />
              <input value={matSearch} onChange={(e) => setMatSearch(e.target.value)} placeholder="Search material or SKU..." className={`${inputCls} pl-9`} />
            </div>
            <select value={matCategory} onChange={(e) => setMatCategory(e.target.value)} className={`${inputCls} w-44`}>
              <option value="">All Categories</option>
              {['cement', 'steel', 'sand', 'bricks', 'aggregates', 'paint', 'tiles', 'timber', 'electrical', 'plumbing', 'other'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
                <tr>
                  <th className="px-4 py-3">SKU</th><th className="px-4 py-3">Material</th><th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Unit Price</th><th className="px-4 py-3 text-right">Available</th>
                  <th className="px-4 py-3 text-right">Min Level</th><th className="px-4 py-3">Supplier</th><th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/5">
                {filteredMaterials.map((m) => (
                  <tr key={m.id} className="hover:bg-offwhite-50">
                    <td className="px-4 py-3 font-mono text-xs text-charcoal-500">{m.sku}</td>
                    <td className="px-4 py-3 font-semibold text-charcoal">{m.name}<div className="text-[11px] font-normal text-charcoal-400">{m.warehouse_location}</div></td>
                    <td className="px-4 py-3 text-xs capitalize text-charcoal-500">{m.category_display}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatCurrency(m.unit_price)}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">{Number(m.available_quantity).toLocaleString()} {m.unit}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-charcoal-400">{Number(m.minimum_stock_level).toLocaleString()}</td>
                    <td className="px-4 py-3 text-xs text-charcoal-500">{m.supplier_name || '—'}</td>
                    <td className="px-4 py-3">{m.is_low_stock ? <StatusBadge status="warning" label="Low Stock" /> : <StatusBadge status="active" label="Healthy" />}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'transactions' && (
        <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
              <tr>
                <th className="px-4 py-3">Date</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Material</th>
                <th className="px-4 py-3 text-right">Quantity</th><th className="px-4 py-3 text-right">Total Cost</th>
                <th className="px-4 py-3">Project / Supplier</th><th className="px-4 py-3">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-offwhite-50">
                  <td className="px-4 py-3 text-xs text-charcoal-500">{formatDate(tx.transaction_date)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold capitalize ${tx.transaction_type === 'purchase' ? 'text-forest-700' : 'text-safety-700'}`}>
                      {tx.transaction_type === 'purchase' ? <ArrowDownLeft className="h-3.5 w-3.5" /> : <ArrowUpRight className="h-3.5 w-3.5" />}
                      {tx.transaction_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-charcoal">{tx.material_name}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{Number(tx.quantity).toLocaleString()} {tx.material_unit}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatCurrency(tx.total_cost)}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-500">{tx.project_name || tx.supplier_name || '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-charcoal-400">{tx.reference_number || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'suppliers' && (
        <div className="grid gap-4 md:grid-cols-2">
          {suppliers.map((s) => (
            <div key={s.id} className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-charcoal">{s.name}</h3>
                  <p className="text-xs text-charcoal-400">{s.contact_person} • {s.email}</p>
                </div>
                <span className="rounded bg-forest-50 px-2 py-0.5 text-xs font-bold text-forest-700">★ {s.rating}</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-charcoal/10 pt-3 text-xs">
                <span className="capitalize text-charcoal-500">{s.material_categories}</span>
                <span className="font-bold tabular-nums text-charcoal">{s.purchase_count} orders • {formatCurrency(s.total_spend, true)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={supModal} onClose={() => setSupModal(false)} title="Add Material Supplier" maxWidth="max-w-md">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={submitSupplier} className="space-y-4">
          <Field label="Supplier Name"><input required className={inputCls} value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} placeholder="Valley Aggregates Co." /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Contact Person"><input className={inputCls} value={supForm.contact_person} onChange={(e) => setSupForm({ ...supForm, contact_person: e.target.value })} /></Field>
            <Field label="Phone"><input className={inputCls} value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} /></Field>
          </div>
          <Field label="Email"><input type="email" className={inputCls} value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2"><Field label="Categories"><input className={inputCls} value={supForm.material_categories} onChange={(e) => setSupForm({ ...supForm, material_categories: e.target.value })} placeholder="cement, sand, steel" /></Field></div>
            <Field label="Rating (1-5)"><input type="number" step="0.1" min={1} max={5} className={inputCls} value={supForm.rating} onChange={(e) => setSupForm({ ...supForm, rating: Number(e.target.value) })} /></Field>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setSupModal(false)}>Cancel</Button><Button type="submit" variant="accent">Save Supplier</Button></div>
        </form>
      </Modal>

      <Modal open={matModal} onClose={() => setMatModal(false)} title="Add Construction Material">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={submitMaterial} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Material Name"><input required className={inputCls} value={matForm.name} onChange={(e) => setMatForm({ ...matForm, name: e.target.value })} /></Field>
            <Field label="SKU"><input required className={inputCls} value={matForm.sku} onChange={(e) => setMatForm({ ...matForm, sku: e.target.value })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Category"><select className={inputCls} value={matForm.category} onChange={(e) => setMatForm({ ...matForm, category: e.target.value })}>
              {['cement', 'steel', 'sand', 'bricks', 'aggregates', 'paint', 'tiles', 'timber', 'electrical', 'plumbing', 'other'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select></Field>
            <Field label="Unit"><input className={inputCls} value={matForm.unit} onChange={(e) => setMatForm({ ...matForm, unit: e.target.value })} /></Field>
            <Field label="Unit Price ($)"><input type="number" step="0.01" className={inputCls} value={matForm.unit_price} onChange={(e) => setMatForm({ ...matForm, unit_price: Number(e.target.value) })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Available Qty"><input type="number" className={inputCls} value={matForm.available_quantity} onChange={(e) => setMatForm({ ...matForm, available_quantity: Number(e.target.value) })} /></Field>
            <Field label="Min Stock Level"><input type="number" className={inputCls} value={matForm.minimum_stock_level} onChange={(e) => setMatForm({ ...matForm, minimum_stock_level: Number(e.target.value) })} /></Field>
            <Field label="Warehouse"><input className={inputCls} value={matForm.warehouse_location} onChange={(e) => setMatForm({ ...matForm, warehouse_location: e.target.value })} /></Field>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setMatModal(false)}>Cancel</Button><Button type="submit" variant="accent">Save Material</Button></div>
        </form>
      </Modal>

      <Modal open={txModal} onClose={() => setTxModal(false)} title="Record Stock Movement">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={submitTx} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Material"><select required className={inputCls} value={txForm.material} onChange={(e) => setTxForm({ ...txForm, material: e.target.value })}>
              <option value="">Select material...</option>
              {materials.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.available_quantity} {m.unit})</option>)}
            </select></Field>
            <Field label="Movement Type"><select className={inputCls} value={txForm.transaction_type} onChange={(e) => setTxForm({ ...txForm, transaction_type: e.target.value })}>
              <option value="purchase">Purchase (+)</option>
              <option value="consumption">Consumption (-)</option>
              <option value="return">Return (+)</option>
              <option value="adjustment">Adjustment (=)</option>
            </select></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Quantity"><input type="number" step="0.1" required className={inputCls} value={txForm.quantity} onChange={(e) => setTxForm({ ...txForm, quantity: Number(e.target.value) })} /></Field>
            <Field label="Date"><input type="date" required className={inputCls} value={txForm.transaction_date} onChange={(e) => setTxForm({ ...txForm, transaction_date: e.target.value })} /></Field>
            <Field label="Reference #"><input className={inputCls} value={txForm.reference_number} onChange={(e) => setTxForm({ ...txForm, reference_number: e.target.value })} /></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Project (Optional)"><select className={inputCls} value={txForm.project} onChange={(e) => setTxForm({ ...txForm, project: e.target.value })}>
              <option value="">None</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select></Field>
            <Field label="Supplier (Optional)"><select className={inputCls} value={txForm.supplier} onChange={(e) => setTxForm({ ...txForm, supplier: e.target.value })}>
              <option value="">None</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select></Field>
          </div>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setTxModal(false)}>Cancel</Button><Button type="submit" variant="accent">Log Transaction</Button></div>
        </form>
      </Modal>
    </div>
  );
};
