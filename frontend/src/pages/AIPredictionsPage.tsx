import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Info,
  Package,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button, Field, Modal, PageHeader, StatusBadge, inputCls } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { api, extractList, getErrorMessage } from '@/services/api';
import { MLModelVersion, MLPrediction, Project } from '@/types';
import { formatCurrency, formatDate } from '@/utils/format';

export const AIPredictionsPage: React.FC = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState<'cost' | 'delay' | 'resources' | 'models' | 'datasets' | 'history'>('cost');
  const [projects, setProjects] = useState<Project[]>([]);
  const [models, setModels] = useState<MLModelVersion[]>([]);
  const [datasets, setDatasets] = useState<any[]>([]);
  const [history, setHistory] = useState<MLPrediction[]>([]);
  const [activePred, setActivePred] = useState<MLPrediction | null>(null);
  const [dsFile, setDsFile] = useState<File | null>(null);
  const [dsModelType, setDsModelType] = useState('cost_overrun');
  const [dsLabel, setDsLabel] = useState('historical_import');
  const [running, setRunning] = useState(false);
  const [retraining, setRetraining] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const [costForm, setCostForm] = useState({
    project_id: '', project_type: 'commercial', initial_budget: 10000000, duration_days: 365,
    area_sqft: 65000, material_price_index: 1.12, labour_expense_ratio: 0.30,
    equipment_expense_ratio: 0.14, progress_percent: 45, historical_expenditure: 5200000,
    resource_utilization: 0.74, scope_changes: 2,
  });

  const [delayForm, setDelayForm] = useState({
    project_id: '', duration_days: 360, milestones_total: 8, milestones_completed: 3,
    current_progress: 44, planned_progress: 60, labour_availability: 0.76,
    material_shortage_score: 0.45, equipment_downtime_hours: 48, historical_delay_days: 8,
    weather_delay_days: 6,
  });

  const [resForm, setResForm] = useState({
    project_id: '', project_type: 'commercial', area_sqft: 65000, floors: 10,
    current_progress: 45, duration_days: 365, schedule_pressure: 0.10,
    assigned_machines: 6, site_workers: 48, downtime_hours: 18,
  });

  const load = async () => {
    const [p, m, h, d] = await Promise.all([
      api.get('/projects/'), api.get('/ml/models/'), api.get('/ml/history/'), api.get('/ml/datasets/'),
    ]);
    const pList = extractList<Project>(p.data);
    setProjects(pList);
    setModels(extractList<MLModelVersion>(m.data).filter((x) => x.is_active));
    setHistory(extractList<MLPrediction>(h.data));
    setDatasets(extractList<any>(d.data));
    if (!costForm.project_id && pList.length) {
      const p0 = pList[0];
      setCostForm((f) => ({ ...f, project_id: String(p0.id), project_type: p0.project_type, initial_budget: Number(p0.estimated_budget), area_sqft: Number(p0.area_sqft), duration_days: p0.estimated_duration_days, progress_percent: Number(p0.completion_percent), historical_expenditure: p0.actual_spent || Number(p0.estimated_budget) * 0.4 }));
      setDelayForm((f) => ({ ...f, project_id: String(p0.id), duration_days: p0.estimated_duration_days, current_progress: Number(p0.completion_percent), planned_progress: Number(p0.planned_progress_percent), weather_delay_days: p0.weather_delay_days }));
      setResForm((f) => ({ ...f, project_id: String(p0.id), project_type: p0.project_type, area_sqft: Number(p0.area_sqft), floors: p0.floors, current_progress: Number(p0.completion_percent), duration_days: p0.estimated_duration_days }));
    }
  };

  useEffect(() => { load(); }, []);

  const runPrediction = async (endpoint: string, payload: Record<string, any>) => {
    setRunning(true); setErr(''); setMsg('');
    try {
      const { data } = await api.post(endpoint, { ...payload, project_id: payload.project_id || null });
      setActivePred(data);
      const h = await api.get('/ml/history/');
      setHistory(extractList<MLPrediction>(h.data));
    } catch (error) { setErr(getErrorMessage(error)); }
    finally { setRunning(false); }
  };

  const handleRetrain = async () => {
    setRetraining(true); setErr(''); setMsg('');
    try {
      const { data } = await api.post('/ml/models/retrain/');
      setMsg(data.message);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
    finally { setRetraining(false); }
  };

  const handleDatasetUpload = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setMsg('');
    if (!dsFile) { setErr('Please select a CSV dataset file.'); return; }
    const fd = new FormData();
    fd.append('model_type', dsModelType);
    fd.append('data_label', dsLabel);
    fd.append('file', dsFile);
    try {
      const { data } = await api.post('/ml/datasets/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setMsg(`Uploaded ${data.row_count} rows (${data.is_valid ? 'Valid schema' : 'Validation issues found'}).`);
      setDsFile(null);
      load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Modules 06–08 • Local ML Engine"
        title="AI Prediction & Intelligence"
        subtitle="Local Scikit-learn & XGBoost models predicting cost overruns, schedule delays, material demand, labour, and equipment utilization."
        actions={
          (user?.role === 'super_admin' || user?.role === 'project_manager') && (
            <Button variant="secondary" onClick={handleRetrain} disabled={retraining}>
              <RefreshCw className={`h-4 w-4 ${retraining ? 'animate-spin' : ''}`} />
              {retraining ? 'Retraining...' : 'Retrain All Models'}
            </Button>
          )
        }
      />

      {/* Transparency Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-safety-200 bg-safety-50/70 px-4 py-3 text-xs text-charcoal-600">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-safety-600" />
        <div>
          <strong className="text-charcoal">Transparency Notice (Synthetic Development Models):</strong> Initial models are trained locally on clearly labeled synthetic construction datasets (850 simulated projects per model) with zero external AI APIs. Always review evaluation metrics below and retrain with verified historical company records before making contractual commitments.
        </div>
      </div>

      {msg && <div className="rounded-lg border border-forest-200 bg-forest-50 px-4 py-2.5 text-xs font-semibold text-forest-700">{msg}</div>}
      {err && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-700">{err}</div>}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-charcoal/10">
        {[
          { key: 'cost', label: 'Cost Overrun' },
          { key: 'delay', label: 'Delay Forecast' },
          { key: 'resources', label: 'Resource Demand' },
          { key: 'models', label: `Model Metrics (${models.length})` },
          { key: 'datasets', label: `Datasets (${datasets.length})` },
          { key: 'history', label: `History (${history.length})` },
        ].map((t) => (
          <button key={t.key} onClick={() => setTab(t.key as any)} className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors ${tab === t.key ? 'border-safety text-charcoal' : 'border-transparent text-charcoal-400 hover:text-charcoal'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Prediction Runners */}
      {(tab === 'cost' || tab === 'delay' || tab === 'resources') && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-charcoal/10 bg-white p-6 shadow-card lg:col-span-5">
            {tab === 'cost' && (
              <form onSubmit={(e) => { e.preventDefault(); runPrediction('/ml/predict/cost-overrun/', costForm); }} className="space-y-3.5">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-charcoal"><TrendingUp className="h-4 w-4 text-safety" /> Cost Overrun Input Features</h3>
                <Field label="Link Project (Optional)"><select className={inputCls} value={costForm.project_id} onChange={(e) => setCostForm({ ...costForm, project_id: e.target.value })}><option value="">Custom Scenario</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}</select></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Initial Budget ($)"><input type="number" className={inputCls} value={costForm.initial_budget} onChange={(e) => setCostForm({ ...costForm, initial_budget: Number(e.target.value) })} /></Field>
                  <Field label="Spent to Date ($)"><input type="number" className={inputCls} value={costForm.historical_expenditure} onChange={(e) => setCostForm({ ...costForm, historical_expenditure: Number(e.target.value) })} /></Field>
                  <Field label="Progress (%)"><input type="number" min={1} max={100} className={inputCls} value={costForm.progress_percent} onChange={(e) => setCostForm({ ...costForm, progress_percent: Number(e.target.value) })} /></Field>
                  <Field label="Material Price Index"><input type="number" step="0.01" className={inputCls} value={costForm.material_price_index} onChange={(e) => setCostForm({ ...costForm, material_price_index: Number(e.target.value) })} /></Field>
                  <Field label="Resource Util (0–1)"><input type="number" step="0.02" min={0.1} max={1} className={inputCls} value={costForm.resource_utilization} onChange={(e) => setCostForm({ ...costForm, resource_utilization: Number(e.target.value) })} /></Field>
                  <Field label="Scope Changes"><input type="number" min={0} className={inputCls} value={costForm.scope_changes} onChange={(e) => setCostForm({ ...costForm, scope_changes: Number(e.target.value) })} /></Field>
                </div>
                <Button type="submit" variant="accent" className="w-full" disabled={running}><BrainCircuit className="h-4 w-4" />{running ? 'Running XGBoost...' : 'Predict Cost Overrun'}</Button>
              </form>
            )}

            {tab === 'delay' && (
              <form onSubmit={(e) => { e.preventDefault(); runPrediction('/ml/predict/delay/', delayForm); }} className="space-y-3.5">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-charcoal"><Clock className="h-4 w-4 text-safety" /> Schedule Delay Input Features</h3>
                <Field label="Link Project (Optional)"><select className={inputCls} value={delayForm.project_id} onChange={(e) => setDelayForm({ ...delayForm, project_id: e.target.value })}><option value="">Custom Scenario</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}</select></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Current Progress %"><input type="number" className={inputCls} value={delayForm.current_progress} onChange={(e) => setDelayForm({ ...delayForm, current_progress: Number(e.target.value) })} /></Field>
                  <Field label="Planned Progress %"><input type="number" className={inputCls} value={delayForm.planned_progress} onChange={(e) => setDelayForm({ ...delayForm, planned_progress: Number(e.target.value) })} /></Field>
                  <Field label="Labour Avail (0–1)"><input type="number" step="0.02" className={inputCls} value={delayForm.labour_availability} onChange={(e) => setDelayForm({ ...delayForm, labour_availability: Number(e.target.value) })} /></Field>
                  <Field label="Material Shortage (0–1)"><input type="number" step="0.02" className={inputCls} value={delayForm.material_shortage_score} onChange={(e) => setDelayForm({ ...delayForm, material_shortage_score: Number(e.target.value) })} /></Field>
                  <Field label="Equip Downtime (hrs)"><input type="number" className={inputCls} value={delayForm.equipment_downtime_hours} onChange={(e) => setDelayForm({ ...delayForm, equipment_downtime_hours: Number(e.target.value) })} /></Field>
                  <Field label="Weather Delay (Manual d)"><input type="number" className={inputCls} value={delayForm.weather_delay_days} onChange={(e) => setDelayForm({ ...delayForm, weather_delay_days: Number(e.target.value) })} /></Field>
                </div>
                <Button type="submit" variant="accent" className="w-full" disabled={running}><BrainCircuit className="h-4 w-4" />{running ? 'Running Random Forest...' : 'Predict Schedule Delay'}</Button>
              </form>
            )}

            {tab === 'resources' && (
              <form onSubmit={(e) => { e.preventDefault(); runPrediction('/ml/predict/resources/', resForm); }} className="space-y-3.5">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-charcoal"><Package className="h-4 w-4 text-safety" /> 30-Day Resource Forecast Inputs</h3>
                <Field label="Link Project (Optional)"><select className={inputCls} value={resForm.project_id} onChange={(e) => setResForm({ ...resForm, project_id: e.target.value })}><option value="">Custom Scenario</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}</select></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Area (sq.ft)"><input type="number" className={inputCls} value={resForm.area_sqft} onChange={(e) => setResForm({ ...resForm, area_sqft: Number(e.target.value) })} /></Field>
                  <Field label="Floors"><input type="number" className={inputCls} value={resForm.floors} onChange={(e) => setResForm({ ...resForm, floors: Number(e.target.value) })} /></Field>
                  <Field label="Progress %"><input type="number" className={inputCls} value={resForm.current_progress} onChange={(e) => setResForm({ ...resForm, current_progress: Number(e.target.value) })} /></Field>
                  <Field label="Duration (days)"><input type="number" className={inputCls} value={resForm.duration_days} onChange={(e) => setResForm({ ...resForm, duration_days: Number(e.target.value) })} /></Field>
                  <Field label="Assigned Machines"><input type="number" className={inputCls} value={resForm.assigned_machines} onChange={(e) => setResForm({ ...resForm, assigned_machines: Number(e.target.value) })} /></Field>
                  <Field label="Site Workers"><input type="number" className={inputCls} value={resForm.site_workers} onChange={(e) => setResForm({ ...resForm, site_workers: Number(e.target.value) })} /></Field>
                </div>
                <Button type="submit" variant="accent" className="w-full" disabled={running}><Sparkles className="h-4 w-4" />{running ? 'Forecasting...' : 'Forecast Materials, Labour & Fleet'}</Button>
              </form>
            )}
          </div>

          {/* Prediction Result Panel */}
          <div className="rounded-xl border border-charcoal/10 bg-white p-6 shadow-card lg:col-span-7">
            {!activePred ? (
              <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                <BrainCircuit className="mb-3 h-10 w-10 text-concrete" />
                <h4 className="font-display text-lg font-bold text-charcoal">Run a local ML prediction</h4>
                <p className="mt-1 max-w-sm text-sm text-charcoal-400">
                  Adjust project parameters on the left and run inference to view predicted outcomes, risk scoring, contributing factors, and corrective actions.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-charcoal/10 pb-4">
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-concrete-dark">{activePred.model_type_display} • {activePred.model_version_tag}</div>
                    <h3 className="mt-1 font-display text-xl font-bold text-charcoal">{activePred.summary}</h3>
                  </div>
                  <StatusBadge status={activePred.risk_level} label={`${activePred.risk_level} Risk`} />
                </div>

                {/* Output specifics */}
                {activePred.model_type === 'cost_overrun' && (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-offwhite-100 p-3.5"><div className="text-[11px] text-charcoal-400">Predicted Final Cost</div><div className="mt-1 font-display text-xl font-bold tabular-nums">{formatCurrency(activePred.output_data.predicted_final_cost, true)}</div></div>
                    <div className="rounded-lg bg-offwhite-100 p-3.5"><div className="text-[11px] text-charcoal-400">Cost Deviation</div><div className="mt-1 font-display text-xl font-bold tabular-nums text-safety-700">{activePred.output_data.overrun_percent > 0 ? '+' : ''}{activePred.output_data.overrun_percent}%</div></div>
                    <div className="rounded-lg bg-offwhite-100 p-3.5"><div className="text-[11px] text-charcoal-400">Overrun Probability</div><div className="mt-1 font-display text-xl font-bold tabular-nums">{activePred.output_data.overrun_probability_percent}%</div></div>
                  </div>
                )}

                {activePred.model_type === 'delay' && (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-offwhite-100 p-3.5"><div className="text-[11px] text-charcoal-400">Estimated Delay</div><div className="mt-1 font-display text-xl font-bold tabular-nums text-safety-700">{activePred.output_data.estimated_delay_days} days</div></div>
                    <div className="rounded-lg bg-offwhite-100 p-3.5"><div className="text-[11px] text-charcoal-400">Projected Completion</div><div className="mt-1 font-display text-base font-bold">{formatDate(activePred.output_data.predicted_completion_date)}</div></div>
                    <div className="rounded-lg bg-offwhite-100 p-3.5"><div className="text-[11px] text-charcoal-400">Model Confidence</div><div className="mt-1 font-display text-xl font-bold tabular-nums">{Math.round((activePred.output_data.risk_confidence || 0) * 100)}%</div></div>
                  </div>
                )}

                {activePred.model_type === 'material_demand' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-lg bg-offwhite-100 p-3.5"><div className="text-[11px] text-charcoal-400">Recommended Crew Headcount</div><div className="mt-1 font-display text-xl font-bold tabular-nums">{activePred.output_data.recommended_workers} workers</div></div>
                      <div className="rounded-lg bg-offwhite-100 p-3.5"><div className="text-[11px] text-charcoal-400">Forecast Fleet Utilization</div><div className="mt-1 font-display text-xl font-bold tabular-nums text-forest">{activePred.output_data.predicted_equipment_utilization_percent}%</div></div>
                    </div>
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-charcoal/10 text-[10px] font-bold uppercase text-charcoal-400"><tr><th className="py-2">Resource</th><th className="py-2 text-right">30d Demand</th><th className="py-2 text-right">Current Stock</th><th className="py-2 text-right">Shortage</th><th className="py-2 text-right">Suggested PO</th></tr></thead>
                      <tbody className="divide-y divide-charcoal/5">
                        {(activePred.output_data.material_requirements || []).map((r: any) => (
                          <tr key={r.resource}><td className="py-2 font-semibold">{r.resource} ({r.unit})</td><td className="py-2 text-right tabular-nums">{r.predicted_demand.toLocaleString()}</td><td className="py-2 text-right tabular-nums">{r.current_stock.toLocaleString()}</td><td className={`py-2 text-right font-bold tabular-nums ${r.expected_shortage > 0 ? 'text-safety-700' : 'text-forest'}`}>{r.expected_shortage.toLocaleString()}</td><td className="py-2 text-right font-bold tabular-nums">{r.suggested_purchase_quantity.toLocaleString()}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-charcoal-500">Major Contributing Factors</h4>
                  <div className="space-y-2">
                    {activePred.contributing_factors.map((f, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 rounded-lg border border-charcoal/10 bg-offwhite-50 p-3 text-xs">
                        <AlertTriangle className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${f.impact === 'high' ? 'text-safety' : 'text-forest'}`} />
                        <div><strong className="text-charcoal">{f.factor}:</strong> <span className="text-charcoal-500">{f.detail}</span></div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-charcoal-500">Recommended Actions</h4>
                  <ul className="space-y-1.5 text-xs text-charcoal-600">
                    {activePred.recommendations.map((rec, idx) => (
                      <li key={idx} className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest" />{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Model Evaluation Metrics Tab */}
      {tab === 'models' && (
        <div className="grid gap-5 md:grid-cols-2">
          {models.map((m) => {
            const impData = Object.entries(m.feature_importance || {}).slice(0, 6).map(([k, v]) => ({ feature: k.replace(/_/g, ' '), importance: Math.round(v * 100) }));
            return (
              <div key={m.id} className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-card">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] font-bold text-safety-600">{m.version} • {m.data_source}</div>
                    <h3 className="mt-0.5 font-display text-base font-bold text-charcoal">{m.model_type_display}</h3>
                    <p className="text-xs text-charcoal-400">{m.algorithm} • {m.training_samples} training rows</p>
                  </div>
                  <StatusBadge status="active" label="Active" />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                  {m.metrics?.regression && (
                    <>
                      <div className="rounded-lg bg-offwhite-100 p-2.5"><div className="text-[10px] uppercase text-charcoal-400">R² Score</div><div className="font-mono text-sm font-bold text-forest">{m.metrics.regression.r2}</div></div>
                      <div className="rounded-lg bg-offwhite-100 p-2.5"><div className="text-[10px] uppercase text-charcoal-400">MAE</div><div className="font-mono text-sm font-bold text-charcoal">{m.metrics.regression.mae}</div></div>
                      <div className="rounded-lg bg-offwhite-100 p-2.5"><div className="text-[10px] uppercase text-charcoal-400">RMSE</div><div className="font-mono text-sm font-bold text-charcoal">{m.metrics.regression.rmse}</div></div>
                    </>
                  )}
                </div>

                {m.metrics?.classification && (
                  <div className="mt-2 flex justify-between rounded-lg bg-charcoal-50 px-3 py-2 text-[11px] text-charcoal-600">
                    <span>Classifier Accuracy: <strong>{Math.round(m.metrics.classification.accuracy * 100)}%</strong></span>
                    <span>F1 Score: <strong>{m.metrics.classification.f1_score}</strong></span>
                  </div>
                )}

                {impData.length > 0 && (
                  <div className="mt-4 h-36">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={impData} layout="vertical" margin={{ left: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E1E5E2" horizontal={false} />
                        <XAxis type="number" unit="%" tick={{ fontSize: 10 }} hide />
                        <YAxis type="category" dataKey="feature" width={115} tick={{ fontSize: 10, fill: '#49504B' }} axisLine={false} tickLine={false} />
                        <Tooltip formatter={(v: number) => `${v}%`} />
                        <Bar dataKey="importance" fill="#344B3C" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}

                <p className="mt-3 border-t border-charcoal/10 pt-2.5 text-[11px] text-charcoal-400">
                  <strong>Limitation:</strong> {m.limitations}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Historical Dataset Upload & Validation Tab */}
      {tab === 'datasets' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleDatasetUpload} className="space-y-4 rounded-xl border border-charcoal/10 bg-white p-6 shadow-card lg:col-span-5">
            <h3 className="flex items-center gap-2 font-display text-base font-bold text-charcoal"><Upload className="h-4 w-4 text-safety" /> Import Historical CSV</h3>
            <p className="text-xs text-charcoal-400">Upload verified historical project CSVs. Files are automatically validated for required columns, nulls, and minimum row count before training.</p>
            <Field label="Target Model">
              <select className={inputCls} value={dsModelType} onChange={(e) => setDsModelType(e.target.value)}>
                <option value="cost_overrun">Cost Overrun</option>
                <option value="delay">Construction Delay</option>
                <option value="material_demand">Material Demand</option>
                <option value="labour_requirement">Labour Requirement</option>
                <option value="equipment_utilization">Equipment Utilization</option>
              </select>
            </Field>
            <Field label="Dataset Label"><input className={inputCls} value={dsLabel} onChange={(e) => setDsLabel(e.target.value)} placeholder="q4_2026_historical" /></Field>
            <Field label="CSV File"><input type="file" accept=".csv" required onChange={(e) => setDsFile(e.target.files?.[0] || null)} className={inputCls} /></Field>
            <Button type="submit" variant="accent" className="w-full"><Upload className="h-4 w-4" /> Validate & Import CSV</Button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white p-5 shadow-card lg:col-span-7">
            <h3 className="mb-3 font-display text-base font-bold text-charcoal">Uploaded Datasets</h3>
            {datasets.length === 0 ? (
              <p className="py-10 text-center text-xs text-charcoal-400">No custom historical datasets uploaded yet. Active models use clearly labeled synthetic development data.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-charcoal/10 text-[10px] font-bold uppercase text-charcoal-400">
                  <tr><th className="py-2">Model</th><th className="py-2">Label</th><th className="py-2 text-right">Rows</th><th className="py-2">Status</th><th className="py-2">Missing Cols</th></tr>
                </thead>
                <tbody className="divide-y divide-charcoal/5">
                  {datasets.map((d) => (
                    <tr key={d.id}>
                      <td className="py-2.5 font-semibold text-charcoal">{d.model_type}</td>
                      <td className="py-2.5 text-charcoal-500">{d.data_label}</td>
                      <td className="py-2.5 text-right tabular-nums">{d.row_count}</td>
                      <td className="py-2.5"><StatusBadge status={d.is_valid ? 'active' : 'warning'} label={d.is_valid ? 'Valid' : 'Invalid'} /></td>
                      <td className="py-2.5 font-mono text-[11px] text-safety-700">{(d.validation_report?.missing_required_columns || []).join(', ') || 'None'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Prediction History */}
      {tab === 'history' && (
        <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase tracking-wider text-charcoal-500">
              <tr><th className="px-4 py-3">Date</th><th className="px-4 py-3">Model</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Summary</th><th className="px-4 py-3">Risk</th><th className="px-4 py-3">Inspect</th></tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {history.map((h) => (
                <tr key={h.id} className="hover:bg-offwhite-50">
                  <td className="px-4 py-3 text-xs text-charcoal-500">{formatDate(h.created_at)}</td>
                  <td className="px-4 py-3 text-xs font-semibold text-charcoal">{h.model_type_display}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-500">{h.project_name}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-600">{h.summary}</td>
                  <td className="px-4 py-3"><StatusBadge status={h.risk_level} /></td>
                  <td className="px-4 py-3"><Button size="sm" variant="ghost" onClick={() => { setActivePred(h); setTab(h.model_type === 'delay' ? 'delay' : h.model_type === 'material_demand' ? 'resources' : 'cost'); }}>View</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
