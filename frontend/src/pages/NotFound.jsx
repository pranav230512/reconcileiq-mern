import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
export default function NotFound() {
  return <div className="flex min-h-[60vh] flex-col items-center justify-center text-center"><SearchX size={46} className="text-brand-400" /><p className="mt-5 text-5xl font-extrabold text-brand-900">404</p><h1 className="mt-2 text-xl font-bold">This page has no matching record</h1><p className="mt-2 max-w-sm text-sm muted">The route you requested does not exist in ReconcileIQ.</p><Link className="btn-primary mt-6" to="/dashboard">Back to overview</Link></div>;
}
