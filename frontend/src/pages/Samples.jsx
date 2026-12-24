import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, Download, ArrowRight, FileSpreadsheet } from 'lucide-react';
import api, { messageOf } from '../services/api.js';
import { PageHeader, Loading, ErrorBox } from '../components/UI.jsx';

export default function Samples() {
  const [samples, setSamples] = useState(null); const [error, setError] = useState(''); const navigate = useNavigate();
  useEffect(() => { api.get('/samples').then((r) => setSamples(r.data)).catch((e) => setError(messageOf(e))); }, []);
  const useSample = (id) => { sessionStorage.setItem('riq-sample', id); navigate('/reconcile'); };
  return <div>
    <PageHeader eyebrow="Sample gallery" title="Sample datasets" description="Fictional employee, inventory and student pairs with built-in mismatches, missing records and duplicate IDs." />
    <ErrorBox message={error} />
    {!samples ? <Loading /> : <div className="grid gap-5 lg:grid-cols-3">{samples.map((s) => <article key={s.id} className="card flex flex-col p-6"><span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-50 text-brand-600"><Database size={21} /></span><h2 className="mt-4 text-lg font-bold text-brand-900">{s.name}</h2><p className="mt-2 text-sm muted">{s.description}</p>
      <div className="mt-4 space-y-2 text-xs"><p className="flex items-center gap-2"><FileSpreadsheet size={14} className="text-brand-400" />{s.filenameA}</p><p className="flex items-center gap-2"><FileSpreadsheet size={14} className="text-purple-400" />{s.filenameB}</p></div>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4"><button className="btn-primary flex-1" onClick={() => useSample(s.id)}>Load into wizard <ArrowRight size={15} /></button><a className="btn-outline !px-2.5" href={`/api/samples/${s.id}/download/a`} onClick={async (e) => { e.preventDefault(); const { data } = await api.get(`/samples/${s.id}/download/a`, { responseType: 'blob' }); const url = URL.createObjectURL(new Blob([data], { type: 'text/csv' })); const a = document.createElement('a'); a.href = url; a.download = s.filenameA; a.click(); URL.revokeObjectURL(url); }} aria-label={`Download ${s.filenameA}`}><Download size={15} /></a><a className="btn-outline !px-2.5" href={`/api/samples/${s.id}/download/b`} onClick={async (e) => { e.preventDefault(); const { data } = await api.get(`/samples/${s.id}/download/b`, { responseType: 'blob' }); const url = URL.createObjectURL(new Blob([data], { type: 'text/csv' })); const a = document.createElement('a'); a.href = url; a.download = s.filenameB; a.click(); URL.revokeObjectURL(url); }} aria-label={`Download ${s.filenameB}`}><Download size={15} /></a></div>
    </article>)}</div>}
  </div>;
}
