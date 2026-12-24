import { useState } from 'react';
import { AlertCircle, CheckCircle2, CircleCheck, Clock3, FileQuestion, XCircle } from 'lucide-react';

export const STATUS_STYLES = {
  matched: 'bg-emerald-50 text-emerald-700',
  field_mismatch: 'bg-amber-50 text-amber-700',
  missing_in_a: 'bg-rose-50 text-rose-700',
  missing_in_b: 'bg-rose-50 text-rose-700',
  duplicate: 'bg-orange-50 text-orange-700',
  invalid: 'bg-red-50 text-red-700',
  open: 'bg-rose-50 text-rose-700',
  in_review: 'bg-amber-50 text-amber-700',
  resolved: 'bg-emerald-50 text-emerald-700',
  ignored: 'bg-slate-100 text-slate-600',
  completed: 'bg-emerald-50 text-emerald-700',
  draft: 'bg-slate-100 text-slate-600',
};
const LABELS = { matched: 'Matched', field_mismatch: 'Field mismatch', missing_in_a: 'Missing in A', missing_in_b: 'Missing in B', duplicate: 'Duplicate ID', invalid: 'Invalid ID', open: 'Open', in_review: 'In review', resolved: 'Resolved', ignored: 'Ignored', completed: 'Completed', draft: 'Draft' };

export function StatusTag({ status, label }) {
  return <span className={`tag ${STATUS_STYLES[status] || 'bg-slate-100 text-slate-600'}`}>{label || LABELS[status] || status}</span>;
}

export function StatCard({ label, value, sub, color = 'indigo', icon: Icon }) {
  const colors = { indigo: 'bg-brand-50 text-brand-600', green: 'bg-emerald-50 text-emerald-600', orange: 'bg-amber-50 text-amber-600', red: 'bg-rose-50 text-rose-600', purple: 'bg-purple-50 text-purple-600' };
  return <div className="card p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-2 text-3xl font-extrabold tabular-nums text-brand-900">{value ?? '—'}</p>{sub && <p className="mt-1 text-xs muted">{sub}</p>}</div>{Icon && <span className={`rounded-xl p-2.5 ${colors[color]}`}><Icon size={19} /></span>}</div></div>;
}

export function Loading() { return <div className="flex items-center justify-center py-16"><div className="h-8 w-8 animate-spin rounded-full border-[3px] border-brand-500 border-t-transparent" aria-label="Loading" /></div>; }
export function ErrorBox({ message }) { return !message ? null : <div role="alert" className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><AlertCircle size={17} />{message}</div>; }
export function SuccessBox({ message }) { return !message ? null : <div role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"><CheckCircle2 size={17} />{message}</div>; }
export function EmptyState({ title, description, action, icon: Icon = FileQuestion }) {
  return <div className="card flex flex-col items-center justify-center px-6 py-14 text-center"><Icon size={34} className="mb-3 text-brand-300" /><h3 className="text-base font-bold text-brand-900">{title}</h3><p className="mt-1 max-w-md text-sm muted">{description}</p>{action && <div className="mt-5">{action}</div>}</div>;
}
export function Modal({ open, onClose, title, children, wide = false }) {
  if (!open) return null;
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-900/40 p-4" onClick={onClose} role="presentation"><div className={`card max-h-[88vh] w-full overflow-y-auto p-6 ${wide ? 'max-w-4xl' : 'max-w-lg'}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold text-brand-900">{title}</h2><button className="btn-outline !px-2 !py-1" onClick={onClose} aria-label="Close">✕</button></div>{children}</div></div>;
}
export function ConfirmDialog({ open, onClose, onConfirm, title, message }) {
  return <Modal open={open} onClose={onClose} title={title}><p className="text-sm muted">{message}</p><div className="mt-6 flex justify-end gap-2"><button className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-danger" onClick={() => { onConfirm(); onClose(); }}>Delete job</button></div></Modal>;
}
export function Toast({ toast, onClose }) {
  if (!toast) return null;
  return <div className="fixed bottom-5 right-5 z-[60] flex max-w-sm items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-lift" role="status">{toast.type === 'error' ? <XCircle size={18} className="text-rose-500" /> : <CircleCheck size={18} className="text-emerald-500" />}<span>{toast.message}</span><button className="ml-2 muted" onClick={onClose} aria-label="Dismiss">✕</button></div>;
}
export function useToast() {
  const [toast, setToast] = useState(null);
  return [toast, (message, type = 'success') => setToast({ message, type }), () => setToast(null)];
}
export function PageHeader({ eyebrow, title, description, action }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-brand-500">{eyebrow}</p><h1 className="heading mt-1">{title}</h1><p className="mt-1 text-sm muted">{description}</p></div>{action}</div>;
}
export function TimeIcon() { return <Clock3 size={16} className="text-slate-400" />; }
