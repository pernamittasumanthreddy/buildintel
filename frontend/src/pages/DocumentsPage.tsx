import React, { useEffect, useState } from 'react';
import { Download, Eye, FileText, Search, Trash2, Upload } from 'lucide-react';
import { Button, EmptyState, Field, Modal, PageHeader, StatusBadge, inputCls } from '@/components/ui';
import { api, extractList, getErrorMessage } from '@/services/api';
import { formatDate, formatFileSize } from '@/utils/format';

export const DocumentsPage: React.FC = () => {
  const [docs, setDocs] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [modal, setModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<any>(null);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [search, setSearch] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({ project: '', title: '', category: 'contract', description: '' });
  const [err, setErr] = useState('');

  const load = async () => {
    const params: Record<string, string> = {};
    if (categoryFilter) params.category = categoryFilter;
    if (projectFilter) params.project = projectFilter;
    if (search) params.search = search;
    const [d, p] = await Promise.all([api.get('/documents/', { params }), api.get('/projects/')]);
    setDocs(extractList(d.data));
    setProjects(extractList(p.data));
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [categoryFilter, projectFilter]);

  const isImage = (doc: any) => /\.(png|jpg|jpeg|webp)$/i.test(doc?.original_filename || '');
  const isPdf = (doc: any) => /\.pdf$/i.test(doc?.original_filename || '');

  const upload = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!file) { setErr('Please select a file to upload.'); return; }
    const fd = new FormData();
    fd.append('project', form.project);
    fd.append('title', form.title);
    fd.append('category', form.category);
    fd.append('description', form.description);
    fd.append('file', file);
    try {
      await api.post('/documents/', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setModal(false); setFile(null); load();
    } catch (error) { setErr(getErrorMessage(error)); }
  };

  const download = async (doc: any) => {
    const res = await api.get(`/documents/${doc.id}/download/`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const a = document.createElement('a');
    a.href = url; a.download = doc.original_filename || doc.title; a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Module 12 • Document Vault"
        title="Project Documents"
        subtitle="Upload, organize, validate, and securely download contracts, invoices, engineering drawings, purchase records, and site photos."
        actions={<Button variant="accent" onClick={() => setModal(true)}><Upload className="h-4 w-4" /> Upload Document</Button>}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal-300" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
            placeholder="Search title or filename..."
            className={`${inputCls} pl-9`}
          />
        </div>
        <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className={`${inputCls} w-56`}>
          <option value="">All Projects</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.code} — {p.name}</option>)}
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className={`${inputCls} w-48`}>
          <option value="">All Categories</option>
          <option value="contract">Contract</option>
          <option value="invoice">Invoice</option>
          <option value="purchase_record">Purchase Record</option>
          <option value="engineering">Engineering Drawing</option>
          <option value="photo">Site Photo</option>
          <option value="report">Report</option>
          <option value="other">Other</option>
        </select>
        <Button variant="secondary" onClick={load}>Filter</Button>
      </div>

      {docs.length === 0 ? (
        <EmptyState icon={<FileText className="h-6 w-6" />} title="No documents uploaded yet" description="Upload PDF contracts, engineering drawings, invoices, or site photographs with automatic file validation." action={<Button variant="accent" onClick={() => setModal(true)}>Upload First Document</Button>} />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-charcoal/10 bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-charcoal/10 bg-offwhite-100 text-[11px] font-bold uppercase text-charcoal-500">
              <tr><th className="px-4 py-3">Document</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Project</th><th className="px-4 py-3">Size</th><th className="px-4 py-3">Uploaded</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {docs.map((d) => (
                <tr key={d.id} className="hover:bg-offwhite-50">
                  <td className="px-4 py-3 font-semibold text-charcoal">{d.title}<div className="text-[11px] font-normal text-charcoal-400">{d.original_filename}</div></td>
                  <td className="px-4 py-3"><StatusBadge status="info" label={d.category_display} /></td>
                  <td className="px-4 py-3 text-xs text-charcoal-500">{d.project_name}</td>
                  <td className="px-4 py-3 text-xs tabular-nums text-charcoal-400">{formatFileSize(d.file_size)}</td>
                  <td className="px-4 py-3 text-xs text-charcoal-400">{formatDate(d.created_at)} • {d.uploaded_by_name}</td>
                  <td className="px-4 py-3 text-right">
                    {(isImage(d) || isPdf(d)) && (
                      <Button size="sm" variant="ghost" onClick={() => setPreviewDoc(d)} title="Preview"><Eye className="h-4 w-4" /></Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => download(d)} title="Download"><Download className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" onClick={async () => { await api.delete(`/documents/${d.id}/`); load(); }} title="Delete"><Trash2 className="h-4 w-4 text-red-600" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!previewDoc} onClose={() => setPreviewDoc(null)} title={previewDoc?.title || 'Preview'} subtitle={previewDoc?.original_filename} maxWidth="max-w-4xl">
        {previewDoc && isImage(previewDoc) && (
          <img src={previewDoc.file_url} alt={previewDoc.title} className="max-h-[70vh] w-full rounded-lg object-contain" />
        )}
        {previewDoc && isPdf(previewDoc) && (
          <iframe src={previewDoc.file_url} title={previewDoc.title} className="h-[70vh] w-full rounded-lg border border-charcoal/10" />
        )}
      </Modal>

      <Modal open={modal} onClose={() => setModal(false)} title="Upload Project Document">
        {err && <div className="mb-3 rounded bg-red-50 p-3 text-xs text-red-700">{err}</div>}
        <form onSubmit={upload} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Project"><select required className={inputCls} value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}><option value="">Select...</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <Field label="Category"><select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="contract">Contract</option><option value="invoice">Invoice</option><option value="purchase_record">Purchase Record</option><option value="engineering">Engineering Drawing</option><option value="photo">Site Photo</option><option value="report">Report</option><option value="other">Other</option>
            </select></Field>
          </div>
          <Field label="Title"><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="File (PDF, DOCX, XLSX, CSV, PNG, JPG, DWG, ZIP — max 25MB)">
            <input type="file" required onChange={(e) => setFile(e.target.files?.[0] || null)} className={inputCls} />
          </Field>
          <Field label="Description"><textarea rows={2} className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><Button type="button" variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button type="submit" variant="accent">Upload</Button></div>
        </form>
      </Modal>
    </div>
  );
};
