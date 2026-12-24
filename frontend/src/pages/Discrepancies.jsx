import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GitCompare, Search, ChevronLeft, ChevronRight, History } from 'lucide-react';
import api, { messageOf } from '../services/api.js';
import { PageHeader, StatusTag, EmptyState, Loading, Modal, Toast, ErrorBox, useToast } from '../components/UI.jsx';

const STATUSES = ['all', 'open', 'in_review', 'resolved', 'ignored'];
export default function Discrepancies() {
  const [items, setItems] = useState([]); const [page, setPage] = useState(1); const [pages, setPages] = useState(1);
  const [status, setStatus] = useState('all'); const [q, setQ] = useState('');
  const [selected, setSelected] = useState(null); const [history, setHistory] = useState(null);
  const [note, setNote] = useState(''); const [reason, setReason] = useState(''); const [newStatus, setNewStatus] = useState('open');
  const [error, setError] = useState(''); const [loading, setLoading] = useState(true);
  const [toast, notify, clearToast] = useToast();

  const load = async (p = 1) => {
    setLoading(true);
    try { const res = await api.get(`/discrepancies?status=${status}&q=${encodeURIComponent(q)}&page=${p}`); setItems(res.data.items); setPage(res.data.page); setPages(res.data.pages); setError(''); }
    catch (e) { setError(messageOf(e)); } finally { setLoading(false); }
  };
  useEffect(() => { const t = setTimeout(() => load(1), 200); return () => clearTimeout(t); }, [status, q]);

  const open = async (d) => {
    setSelected(d); setNote(d.notes || ''); setReason(d.resolutionReason || ''); setNewStatus(d.status); setHistory(null);
    try { const { data } = await api.get(`/discrepancies/${d._id}/history`); setHistory(data); } catch (e) { notify(messageOf(e), 'error'); }
  };
  const save = async () => {
    try { await api.patch(`/discrepancies/${selected._id}`, { status: newStatus, notes: note, resolutionReason: reason }); notify('Discrepancy updated'); setSelected(null); load(page); }
    catch (e) { notify(messageOf(e), 'error'); }
  };

  return <div>
    <PageHeader eyebrow="Resolution workspace" title="Discrepancies" description="Review differences, record decisions and keep a full status history." />
    <div className="card mb-5 flex flex-wrap items-center gap-3 p-4"><div className="relative min-w-[220px] flex-1"><Search size={16} className="absolute left-3 top-3 text-slate-400" /><input className="input !pl-9" placeholder="Search by identifier…" value={q} onChange={(e) => setQ(e.target.value)} /></div><div className="flex flex-wrap gap-1">{STATUSES.map((s) => <button key={s} className={`btn !px-3 !py-1.5 !text-xs ${status === s ? 'btn-primary' : 'btn-outline'}`} onClick={() => setStatus(s)}>{s.replace('_', ' ')}</button>)}</div></div>
    <ErrorBox message={error} />
    {loading ? <Loading /> : items.length === 0 ? <EmptyState icon={GitCompare} title="No discrepancies" description="Run a reconciliation to generate discrepancies, or change the status filter." action={<Link className="btn-primary" to="/reconcile">New reconciliation</Link>} /> : <div className="card overflow-x-auto"><table className="w-full min-w-[760px]"><thead><tr className="bg-slate-50"><th className="th">Identifier</th><th className="th">Job</th><th className="th">Field</th><th className="th">Values</th><th className="th">Status</th><th className="th"></th></tr></thead><tbody>{items.map((d) => <tr key={d._id} className="hover:bg-slate-50/60"><td className="td font-mono font-semibold text-brand-700">{d.identifier}</td><td className="td text-xs">{d.jobName}</td><td className="td">{d.field}</td><td className="td text-xs muted"><span className="font-mono">{d.valueA || '—'}</span> <b>vs</b> <span className="font-mono">{d.valueB || '—'}</span></td><td className="td"><StatusTag status={d.status} /></td><td className="td text-right"><button className="btn-outline !px-2 !py-1 !text-xs" onClick={() => open(d)}>Review</button></td></tr>)}</tbody></table></div>}
    {pages > 1 && <div className="mt-4 flex items-center justify-between text-xs muted"><span>Page {page} of {pages}</span><div className="flex gap-1"><button className="btn-outline !px-2 !py-1" disabled={page <= 1} onClick={() => load(page - 1)}><ChevronLeft size={14} /></button><button className="btn-outline !px-2 !py-1" disabled={page >= pages} onClick={() => load(page + 1)}><ChevronRight size={14} /></button></div></div>}
    <Modal open={Boolean(selected)} onClose={() => setSelected(null)} title={`Review · ${selected?.identifier || ''}`} wide>
      {selected && <div className="space-y-4"><div className="flex items-center gap-2"><StatusTag status={selected.category} /><span className="text-xs muted">{selected.field}</span></div>
        <div className="grid gap-3 sm:grid-cols-2"><div className="rounded-xl border border-slate-200 p-4"><p className="label">Dataset A · original</p><p className="font-mono text-sm break-all">{selected.valueA || '—'}</p><p className="mt-2 text-xs muted">normalized: {selected.normalizedA || '—'}</p></div><div className="rounded-xl border border-slate-200 p-4"><p className="label">Dataset B · original</p><p className="font-mono text-sm break-all">{selected.valueB || '—'}</p><p className="mt-2 text-xs muted">normalized: {selected.normalizedB || '—'}</p></div></div>
        <div className="rounded-xl bg-slate-50 p-3 text-xs muted">The original comparison result is snapshotted and is never changed by a resolution.</div>
        <div><label className="label" htmlFor="dstatus">Status</label><select id="dstatus" className="input" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>{['open', 'in_review', 'resolved', 'ignored'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}</select></div>
        <div><label className="label" htmlFor="dnote">Review notes</label><textarea id="dnote" className="input" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What did you verify?" /></div>
        <div><label className="label" htmlFor="dreason">Resolution reason</label><input id="dreason" className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Source system corrected" /></div>
        <div className="border-t border-slate-100 pt-4"><h3 className="flex items-center gap-2 text-sm font-bold text-brand-900"><History size={16} />Status history</h3>{history ? <ul className="mt-2 space-y-2">{[...(history.embeddedHistory || []), ...(history.logs || []).map((l) => ({ status: l.toStatus, note: l.note, reason: l.reason, changedAt: l.changedAt }))].map((h, i) => <li key={i} className="rounded-lg bg-slate-50 px-3 py-2 text-xs"><b>{h.status}</b> · {new Date(h.changedAt).toLocaleString()}{h.note && <> · {h.note}</>}{h.reason && <> · {h.reason}</>}</li>)}</ul> : <p className="mt-2 text-xs muted">Loading history…</p>}</div>
        <div className="flex justify-end gap-2"><button className="btn-outline" onClick={() => setSelected(null)}>Cancel</button><button className="btn-primary" onClick={save}>Save resolution</button></div>
      </div>}
    </Modal>
    <Toast toast={toast} onClose={clearToast} />
  </div>;
}
