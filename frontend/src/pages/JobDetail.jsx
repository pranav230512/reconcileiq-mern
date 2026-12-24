import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Printer, RefreshCw, Search, ChevronLeft, ChevronRight, ArrowUpDown, Rows3 } from 'lucide-react';
import api, { messageOf } from '../services/api.js';
import { Loading, ErrorBox, StatusTag, StatCard, EmptyState, PageHeader, Toast, useToast } from '../components/UI.jsx';

const CATEGORIES = [['all', 'All'], ['matched', 'Matched'], ['field_mismatch', 'Field mismatch'], ['missing_in_a', 'Missing in A'], ['missing_in_b', 'Missing in B'], ['duplicate', 'Duplicate'], ['invalid', 'Invalid']];

export default function JobDetail() {
  const { id } = useParams();
  const [job, setJob] = useState(null); const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]); const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [category, setCategory] = useState('all'); const [q, setQ] = useState(''); const [sort, setSort] = useState('createdAt'); const [order, setOrder] = useState('desc');
  const [selected, setSelected] = useState(null); const [error, setError] = useState('');
  const [toast, notify, clearToast] = useToast();

  const loadSummary = async () => {
    try { const [{ data: j }, { data: s }] = await Promise.all([api.get(`/reconciliations/${id}`), api.get(`/reconciliations/${id}/summary`)]); setJob(j.job); setSummary(s.summary); }
    catch (e) { setError(messageOf(e)); }
  };
  const loadResults = async (page = 1) => {
    try {
      const p = new URLSearchParams({ category, q, sort, order, page, limit: 15 });
      const { data } = await api.get(`/reconciliations/${id}/results?${p}`);
      setItems(data.items); setPagination({ page: data.page, pages: data.pages, total: data.total });
    } catch (e) { setError(messageOf(e)); }
  };
  useEffect(() => { loadSummary(); }, [id]);
  useEffect(() => { const t = setTimeout(() => loadResults(1), 200); return () => clearTimeout(t); }, [id, category, q, sort, order]);

  const exportFile = async (type) => {
    try {
      const { data } = await api.get(`/reconciliations/${id}/export?type=${type}`, { responseType: type === 'summary' ? 'json' : 'blob' });
      const isJson = type === 'summary';
      const blob = isJson ? new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }) : new Blob([data], { type: 'text/csv' });
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `reconcileiq-${type}-${id}.${isJson ? 'json' : 'csv'}`; a.click(); URL.revokeObjectURL(url);
      notify('Report downloaded');
    } catch (e) { notify(messageOf(e), 'error'); }
  };
  const rerun = async () => {
    try { await api.post(`/reconciliations/${id}/run`, {}); notify('Reconciliation re-run complete'); loadSummary(); loadResults(1); }
    catch (e) { notify(messageOf(e), 'error'); }
  };

  if (error && !job) return <ErrorBox message={error} />;
  if (!job) return <Loading />;
  const s = summary || {};

  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3 no-print"><Link className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600" to="/jobs"><ArrowLeft size={16} />Back to history</Link><div className="flex flex-wrap gap-2"><button className="btn-outline" onClick={() => window.print()}><Printer size={16} />Print</button><button className="btn-outline" onClick={() => exportFile('full')}><Download size={16} />Full CSV</button><button className="btn-outline" onClick={() => exportFile('discrepancies')}><Download size={16} />Discrepancies CSV</button><button className="btn-outline" onClick={() => exportFile('summary')}><Download size={16} />Summary JSON</button><button className="btn-primary" onClick={rerun}><RefreshCw size={16} />Re-run</button></div></div>
    <PageHeader eyebrow="Completed report" title={job.name} description={`Created ${new Date(job.createdAt).toLocaleString()} · ${s.durationMs ?? 0} ms processing time`} action={<StatusTag status={job.status} />} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Dataset A rows" value={s.recordCountA} icon={Rows3} />
      <StatCard label="Dataset B rows" value={s.recordCountB} icon={Rows3} color="purple" />
      <StatCard label="Match rate" value={s.matchRate === undefined ? '—' : `${s.matchRate}%`} sub={`${s.eligiblePairs ?? 0} eligible pairs`} color="green" />
      <StatCard label="Field mismatches" value={s.fieldMismatch} icon={ArrowUpDown} color="orange" />
      <StatCard label="Missing records" value={(s.missingInA || 0) + (s.missingInB || 0)} color="red" />
      <StatCard label="Duplicate IDs" value={s.duplicateIdentifiers} color="orange" />
      <StatCard label="Invalid IDs" value={s.invalidIdentifiers} color="red" />
      <StatCard label="Processing time" value={`${s.durationMs ?? 0} ms`} color="purple" />
    </div>
    <div className="card p-5"><h2 className="font-bold text-brand-900">Comparison configuration</h2><div className="mt-3 flex flex-wrap gap-2 text-xs">{Object.entries(job.mapping || {}).map(([a, b]) => <span key={a} className="rounded-lg bg-slate-100 px-2.5 py-1.5"><b>{a}</b> → {b}</span>)}</div><p className="mt-3 text-xs muted">Unique ID: <b>{job.uniqueField}</b> · Fields compared: {job.compareFields?.join(', ') || 'none'} · Trim: {job.options?.trim ? 'on' : 'off'} · Case-insensitive: {job.options?.caseInsensitive ? 'on' : 'off'}</p><p className="mt-1 text-[11px] muted">Match rate = matched ÷ (matched + field mismatches) × 100, using eligible unique record pairs only.</p></div>
    <div className="card overflow-hidden"><div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-4"><h2 className="mr-auto font-bold text-brand-900">Records ({pagination.total})</h2><div className="relative"><Search size={15} className="absolute left-3 top-2.5 text-slate-400" /><input className="input !pl-9 !py-2 !text-xs" placeholder="Search identifier…" value={q} onChange={(e) => setQ(e.target.value)} /></div><select className="input !w-auto !py-2 !text-xs" value={sort} onChange={(e) => setSort(e.target.value)}><option value="createdAt">Newest</option><option value="identifier">Identifier</option><option value="category">Category</option></select><button className="btn-outline !px-2 !py-2" onClick={() => setOrder(order === 'asc' ? 'desc' : 'asc')} aria-label="Toggle sort order"><ArrowUpDown size={14} /></button></div>
      <div className="flex flex-wrap gap-1 border-b border-slate-100 p-3">{CATEGORIES.map(([v, l]) => <button key={v} className={`btn !px-3 !py-1.5 !text-xs ${category === v ? 'btn-primary' : 'btn-outline'}`} onClick={() => setCategory(v)}>{l}</button>)}</div>
      {items.length === 0 ? <EmptyState title="No records match" description="Adjust the filter or search term." /> : <div className="overflow-x-auto"><table className="w-full min-w-[700px]"><thead><tr className="bg-slate-50"><th className="th">Identifier</th><th className="th">Category</th><th className="th">Row</th><th className="th">Details</th><th className="th"></th></tr></thead><tbody>{items.map((r) => <tr key={r._id} className="hover:bg-slate-50/60"><td className="td font-mono font-semibold text-brand-700">{r.identifier || '(invalid)'}</td><td className="td"><StatusTag status={r.category} /></td><td className="td muted">#{r.rowIndex}</td><td className="td text-xs muted">{r.differences?.length ? r.differences.map((d) => `${d.field}: "${d.valueA}" ≠ "${d.valueB}"`).join('; ') : r.reason || 'No field differences'}</td><td className="td text-right"><button className="btn-outline !px-2 !py-1 !text-xs" onClick={() => setSelected(r)}>Compare</button></td></tr>)}</tbody></table></div>}
      <div className="flex items-center justify-between border-t border-slate-100 p-4 text-xs muted"><span>Page {pagination.page} of {pagination.pages}</span><div className="flex gap-1"><button className="btn-outline !px-2 !py-1" disabled={pagination.page <= 1} onClick={() => loadResults(pagination.page - 1)}><ChevronLeft size={14} /></button><button className="btn-outline !px-2 !py-1" disabled={pagination.page >= pagination.pages} onClick={() => loadResults(pagination.page + 1)}><ChevronRight size={14} /></button></div></div>
    </div>
    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-900/40 p-4" onClick={() => setSelected(null)}><div className="card max-h-[85vh] w-full max-w-3xl overflow-y-auto p-6" onClick={(e) => e.stopPropagation()}><div className="flex items-center justify-between"><h2 className="text-lg font-bold text-brand-900">Record comparison · {selected.identifier || '(invalid)'}</h2><button className="btn-outline !px-2 !py-1" onClick={() => setSelected(null)}>✕</button></div><StatusTag status={selected.category} />
      {selected.differences?.length ? <div className="mt-4 overflow-x-auto"><table className="w-full"><thead><tr className="bg-slate-50"><th className="th">Field</th><th className="th">Dataset A (original)</th><th className="th">Dataset B (original)</th></tr></thead><tbody>{selected.differences.map((d, i) => <tr key={i}><td className="td font-semibold">{d.field}</td><td className="td font-mono text-sm">{d.valueA}</td><td className="td font-mono text-sm">{d.valueB}</td></tr>)}</tbody></table></div> : <div className="mt-4 grid gap-3 sm:grid-cols-2"><pre className="rounded-xl bg-slate-50 p-4 text-xs">{JSON.stringify(selected.originalA || {}, null, 2)}</pre><pre className="rounded-xl bg-slate-50 p-4 text-xs">{JSON.stringify(selected.originalB || {}, null, 2)}</pre></div>}
      <p className="mt-4 text-xs muted">Original uploaded values are preserved. Resolution notes never modify these results.</p>
    </div></div>}
    <Toast toast={toast} onClose={clearToast} />
  </div>;
}
