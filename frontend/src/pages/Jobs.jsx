import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Search, Trash2, Plus, Download, Eye } from 'lucide-react';
import api, { messageOf } from '../services/api.js';
import { PageHeader, StatusTag, EmptyState, Loading, ErrorBox, ConfirmDialog, Toast, useToast } from '../components/UI.jsx';

export default function Jobs() {
  const [jobs, setJobs] = useState([]); const [q, setQ] = useState(''); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const [deleting, setDeleting] = useState(null); const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  const [toast, notify, clearToast] = useToast();
  const load = async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams(); if (q) p.set('q', q); if (from) p.set('from', from); if (to) p.set('to', to);
      const { data } = await api.get(`/reconciliations?${p}`); setJobs(data); setError('');
    } catch (e) { setError(messageOf(e)); } finally { setLoading(false); }
  };
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [q, from, to]);
  const remove = async () => { try { await api.delete(`/reconciliations/${deleting._id}`); notify('Job and related records deleted'); load(); } catch (e) { notify(messageOf(e), 'error'); } };
  const exportSummary = async (id) => {
    try { const { data } = await api.get(`/reconciliations/${id}/export?type=summary`); const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = `summary-${id}.json`; a.click(); URL.revokeObjectURL(url); }
    catch (e) { notify(messageOf(e), 'error'); }
  };
  return <div>
    <PageHeader eyebrow="History" title="Reconciliation jobs" description="Search, review and export all previous comparisons." action={<Link className="btn-primary" to="/reconcile"><Plus size={17} />New reconciliation</Link>} />
    <div className="card mb-5 flex flex-wrap items-end gap-3 p-4"><div className="relative min-w-[240px] flex-1"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input !pl-9" placeholder="Search job names…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search jobs" /></div><div><label className="label" htmlFor="from">From</label><input id="from" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} /></div><div><label className="label" htmlFor="to">To</label><input id="to" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} /></div></div>
    <ErrorBox message={error} />
    {loading ? <Loading /> : jobs.length === 0 ? <EmptyState icon={History} title="No jobs found" description={q || from || to ? 'Try different filters.' : 'Create your first reconciliation.'} action={<Link className="btn-primary" to="/reconcile">New reconciliation</Link>} /> : <div className="card overflow-x-auto"><table className="w-full min-w-[720px]"><thead><tr className="bg-slate-50"><th className="th">Job name</th><th className="th">Status</th><th className="th">Match rate</th><th className="th">Unresolved</th><th className="th">Created</th><th className="th"></th></tr></thead><tbody>{jobs.map((j) => <tr key={j._id} className="hover:bg-slate-50/60"><td className="td font-semibold text-brand-900">{j.name}</td><td className="td"><StatusTag status={j.status} /></td><td className="td font-semibold tabular-nums">{j.summary?.matchRate === null || j.summary === null ? '—' : `${j.summary.matchRate}%`}</td><td className="td"><span className={j.unresolved ? 'font-semibold text-rose-600' : 'muted'}>{j.unresolved}</span></td><td className="td muted">{new Date(j.createdAt).toLocaleString()}</td><td className="td whitespace-nowrap text-right"><Link className="btn-outline !px-2 !py-1.5" to={`/jobs/${j._id}`} aria-label={`Open ${j.name}`}><Eye size={15} /></Link><button className="btn-outline !px-2 !py-1.5" onClick={() => exportSummary(j._id)} aria-label="Export summary"><Download size={15} /></button><button className="btn-outline !px-2 !py-1.5 !text-rose-600" onClick={() => setDeleting(j)} aria-label={`Delete ${j.name}`}><Trash2 size={15} /></button></td></tr>)}</tbody></table></div>}
    <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} title="Delete reconciliation job?" message={`Permanently remove "${deleting?.name}", its results and resolution history?`} />
    <Toast toast={toast} onClose={clearToast} />
  </div>;
}
