import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight, UploadCloud, FileSpreadsheet, Table2, Link2, Fingerprint, SlidersHorizontal, Play, CircleCheck } from 'lucide-react';
import api, { messageOf } from '../services/api.js';
import { parseCsvPreview } from '../utils/csvPreview.js';
import { ErrorBox, Loading, PageHeader } from '../components/UI.jsx';

const STEPS = ['Name job', 'Dataset A', 'Dataset B', 'Preview', 'Map columns', 'Unique ID', 'Rules', 'Run', 'Results'];

function StepBar({ step, go }) {
  return (
    <div className="card mb-6 overflow-x-auto p-4">
      <div className="flex min-w-[720px] items-center">
        {STEPS.map((s, i) => (
          <div key={s} className="flex flex-1 items-center">
            <button
              onClick={() => i <= step && go(i)}
              disabled={i > step}
              className={`flex items-center gap-2 whitespace-nowrap text-[11px] font-semibold ${i === step ? 'text-brand-700' : i < step ? 'text-emerald-600' : 'text-slate-400'}`}
            >
              <span className={`grid h-6 w-6 place-items-center rounded-full text-[10px] ${i < step ? 'bg-emerald-100 text-emerald-700' : i === step ? 'bg-brand-600 text-white' : 'bg-slate-100'}`}>
                {i < step ? <Check size={13} /> : i + 1}
              </span>
              {s}
            </button>
            {i < STEPS.length - 1 && <div className={`mx-2 h-px flex-1 ${i < step ? 'bg-emerald-300' : 'bg-slate-200'}`} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function UploadBox({ label, file, preview, onFile, onText }) {
  return <div className="card p-6"><h2 className="mb-4 font-bold text-brand-900">{label}</h2>
    <label className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/50 px-5 py-10 text-center hover:border-brand-400"><UploadCloud size={32} className="text-brand-400" /><span className="mt-3 text-sm font-semibold text-brand-700">{file?.name || 'Choose a CSV file'}</span><span className="mt-1 text-xs muted">.csv or .txt · max 2 MB · 5,000 rows</span><input type="file" accept=".csv,.txt" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} /></label>
    <div className="mt-4"><label className="label" htmlFor={`paste-${label}`}>Or paste CSV text</label><textarea id={`paste-${label}`} className="input h-28 font-mono text-xs" placeholder="ID,Name,Department&#10;1,Aarav,Engineering" onBlur={(e) => onText(e.target.value)} /></div>
    {preview && <p className="mt-3 text-xs text-emerald-700"><CircleCheck size={14} className="mr-1 inline" />{preview.headers?.length || 0} columns · {preview.total} rows previewed</p>}
  </div>;
}

function TablePreview({ data, title }) {
  if (!data) return <div className="card p-6 text-sm muted">{title}: waiting for data…</div>;
  if (data.error) return <div className="card p-6 text-sm text-rose-600">{title}: {data.error}</div>;
  return <div className="card overflow-hidden"><div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3"><FileSpreadsheet size={17} className="text-brand-500" /><h3 className="font-bold text-brand-900">{title}</h3><span className="text-xs muted">{data.total} rows</span></div><div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="bg-slate-50">{data.headers.map((h) => <th key={h} className="th">{h}</th>)}</tr></thead><tbody>{data.rows.slice(0, 5).map((r, i) => <tr key={i}>{data.headers.map((h) => <td key={h} className="td whitespace-nowrap">{String(r[h])}</td>)}</tr>)}</tbody></table></div></div>;
}

export default function ReconciliationWizard() {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [fileA, setFileA] = useState(null); const [fileB, setFileB] = useState(null);
  const [textA, setTextA] = useState(''); const [textB, setTextB] = useState('');
  const [previewA, setPreviewA] = useState(null); const [previewB, setPreviewB] = useState(null);
  const [job, setJob] = useState(null);
  const [mapping, setMapping] = useState({}); const [uniqueField, setUniqueField] = useState('');
  const [compareFields, setCompareFields] = useState([]);
  const [options, setOptions] = useState({ trim: true, caseInsensitive: true, numericFields: [] });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const sampleId = sessionStorage.getItem('riq-sample');
    if (!sampleId) return;
    sessionStorage.removeItem('riq-sample');
    api.get(`/samples/${sampleId}`).then(({ data }) => {
      setName(`${data.name} comparison`);
      setTextA(data.datasetA); setTextB(data.datasetB);
      setPreviewA(parseCsvPreview(data.datasetA)); setPreviewB(parseCsvPreview(data.datasetB));
      setStep(3);
    }).catch((e) => setError(messageOf(e)));
  }, []);

  const pickFile = async (which, file) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setError('File exceeds the 2 MB limit'); return; }
    const text = await file.text();
    if (which === 'A') { setFileA(file); setTextA(text); setPreviewA(parseCsvPreview(text)); }
    else { setFileB(file); setTextB(text); setPreviewB(parseCsvPreview(text)); }
    setError('');
  };
  const saveText = (which, text) => {
    if (which === 'A') { setTextA(text); setFileA(null); setPreviewA(parseCsvPreview(text)); }
    else { setTextB(text); setFileB(null); setPreviewB(parseCsvPreview(text)); }
  };

  const createJob = async () => {
    setBusy(true); setError('');
    try {
      const fd = new FormData(); fd.append('name', name || 'Untitled reconciliation');
      const a = fileA || new File([textA], 'dataset_a.csv', { type: 'text/csv' });
      const b = fileB || new File([textB], 'dataset_b.csv', { type: 'text/csv' });
      fd.append('fileA', a); fd.append('fileB', b);
      const { data } = await api.post('/reconciliations', fd);
      setJob(data.job);
      setMapping(data.suggestion.mapping || {});
      setUniqueField(data.suggestion.uniqueField || data.previews.A.headers[0]);
      setCompareFields(data.suggestion.compareFields || []);
      return data.job;
    } catch (e) { setError(messageOf(e)); return null; }
    finally { setBusy(false); }
  };
  const run = async () => {
    setBusy(true); setError('');
    try {
      const { data } = await api.post(`/reconciliations/${job._id}/run`, { mapping, uniqueField, compareFields, options });
      setResult(data); setStep(8);
    } catch (e) { setError(messageOf(e)); }
    finally { setBusy(false); }
  };

  const headersA = job?.datasetA?.headers || previewA?.headers || [];
  const headersB = job?.datasetB?.headers || previewB?.headers || [];
  const next = async () => {
    if (step === 0 && name.trim().length < 2) { setError('Enter a job name with at least 2 characters'); return; }
    if (step === 1 && !previewA?.total) { setError('Dataset A needs at least one data row'); return; }
    if (step === 2 && !previewB?.total) { setError('Dataset B needs at least one data row'); return; }
    if (step === 3) { const created = await createJob(); if (!created) return; }
    if (step === 5 && !uniqueField) { setError('Select a unique identifier'); return; }
    if (step === 6) { await run(); return; }
    setStep((s) => Math.min(8, s + 1));
  };

  return <div>
    <PageHeader eyebrow="New reconciliation" title="Reconcile two datasets" description="Follow the steps below. You can go back at any time without losing progress." action={<button className="btn-outline" onClick={() => navigate('/jobs')}>Save & exit</button>} />
    <StepBar step={step} go={setStep} />
    <ErrorBox message={error} />
    <div className="space-y-5">
      {step === 0 && <div className="card max-w-2xl p-6"><h2 className="font-bold text-brand-900">Step 1 · Name this reconciliation</h2><p className="mt-1 text-sm muted">Use a descriptive name you will recognise later.</p><label className="label mt-5" htmlFor="jobname">Job name</label><input id="jobname" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. HR vs Payroll — September" /></div>}
      {step === 1 && <UploadBox label="Step 2 · Upload Dataset A" file={fileA} preview={previewA} onFile={(f) => pickFile('A', f)} onText={(t) => saveText('A', t)} />}
      {step === 2 && <UploadBox label="Step 3 · Upload Dataset B" file={fileB} preview={previewB} onFile={(f) => pickFile('B', f)} onText={(t) => saveText('B', t)} />}
      {step === 3 && <>{busy ? <Loading /> : <><TablePreview data={previewA} title="Dataset A preview" /><TablePreview data={previewB} title="Dataset B preview" /></>}</>}
      {step === 4 && <div className="card p-6"><h2 className="font-bold text-brand-900">Step 5 · Map columns</h2><p className="mt-1 text-sm muted">Match each Dataset A column to the corresponding Dataset B column. Different names are fine.</p><div className="mt-5 overflow-x-auto"><table className="w-full min-w-[560px]"><thead><tr className="bg-slate-50"><th className="th">Dataset A column</th><th className="th">Dataset B column</th></tr></thead><tbody>{headersA.map((h) => <tr key={h}><td className="td font-semibold">{h}</td><td className="td"><select className="input" value={mapping[h] || ''} onChange={(e) => setMapping({ ...mapping, [h]: e.target.value })}><option value="">— not mapped —</option>{headersB.map((b) => <option key={b} value={b}>{b}</option>)}</select></td></tr>)}</tbody></table></div></div>}
      {step === 5 && <div className="card max-w-2xl p-6"><h2 className="flex items-center gap-2 font-bold text-brand-900"><Fingerprint size={18} className="text-brand-500" />Step 6 · Select the unique identifier</h2><p className="mt-1 text-sm muted">Choose the Dataset A column that uniquely identifies each record. Its mapped Dataset B column is shown.</p><div className="mt-5 grid gap-2 sm:grid-cols-2">{headersA.map((h) => <button key={h} className={`rounded-xl border p-4 text-left transition ${uniqueField === h ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-300'}`} onClick={() => setUniqueField(h)}><span className="block text-sm font-semibold">{h}</span><span className="text-xs muted">maps to {mapping[h] || '—'}</span></button>)}</div></div>}
      {step === 6 && <div className="card p-6"><h2 className="flex items-center gap-2 font-bold text-brand-900"><SlidersHorizontal size={18} className="text-brand-500" />Step 7 · Configure comparison rules</h2><p className="mt-1 text-sm muted">Select fields to compare and choose normalization behaviour.</p>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">{headersA.filter((h) => h !== uniqueField).map((h) => <label key={h} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={compareFields.includes(h)} onChange={(e) => setCompareFields(e.target.checked ? [...compareFields, h] : compareFields.filter((x) => x !== h))} />{h}<span className="ml-auto text-xs muted">→ {mapping[h] || '—'}</span></label>)}</div>
        <div className="mt-6 space-y-3 border-t border-slate-100 pt-5"><label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={options.trim} onChange={(e) => setOptions({ ...options, trim: e.target.checked })} />Trim whitespace before comparing</label><label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={options.caseInsensitive} onChange={(e) => setOptions({ ...options, caseInsensitive: e.target.checked })} />Case-insensitive text comparison</label><p className="text-xs muted">Numeric comparison is available per field in the API. Leading zeros are preserved by default.</p></div>
      </div>}
      {step === 7 && <div className="card max-w-2xl p-6"><h2 className="flex items-center gap-2 font-bold text-brand-900"><Play size={18} className="text-brand-500" />Step 8 · Run reconciliation</h2><p className="mt-1 text-sm muted">The comparison engine uses keyed lookups and stores every outcome.</p><dl className="mt-5 space-y-2 rounded-xl bg-slate-50 p-4 text-sm"><div className="flex justify-between"><dt className="muted">Job</dt><dd className="font-semibold">{name}</dd></div><div className="flex justify-between"><dt className="muted">Unique ID</dt><dd className="font-semibold">{uniqueField} → {mapping[uniqueField]}</dd></div><div className="flex justify-between"><dt className="muted">Fields compared</dt><dd className="font-semibold">{compareFields.length}</dd></div><div className="flex justify-between"><dt className="muted">Rows</dt><dd className="font-semibold">{job?.summary?.recordCountA ?? previewA?.total} / {job?.summary?.recordCountB ?? previewB?.total}</dd></div></dl></div>}
      {step === 8 && result && <div className="space-y-5"><div className="card p-6 text-center"><CircleCheck size={44} className="mx-auto text-emerald-500" /><h2 className="mt-3 text-xl font-extrabold text-brand-900">Reconciliation complete</h2><p className="mt-1 text-sm muted">Match rate: <b>{result.summary.matchRate}%</b> across {result.summary.eligiblePairs} eligible unique pairs · {result.summary.durationMs} ms</p><div className="mt-5 flex flex-wrap justify-center gap-2"><button className="btn-primary" onClick={() => navigate(`/jobs/${result.job._id}`)}>View full report</button><button className="btn-outline" onClick={() => navigate('/jobs')}>Back to history</button></div></div>
        <div className="grid gap-3 sm:grid-cols-4">{[['Matched', result.summary.matched, 'bg-emerald-50 text-emerald-700'], ['Mismatches', result.summary.fieldMismatch, 'bg-amber-50 text-amber-700'], ['Missing', result.summary.missingInA + result.summary.missingInB, 'bg-rose-50 text-rose-700'], ['Duplicates', result.summary.duplicateIdentifiers, 'bg-orange-50 text-orange-700']].map(([l, v, c]) => <div key={l} className={`card p-5 ${c}`}><p className="text-xs font-semibold uppercase">{l}</p><p className="mt-2 text-2xl font-extrabold">{v}</p></div>)}</div>
      </div>}
    </div>
    {step < 8 && <div className="mt-6 flex items-center justify-between"><button className="btn-outline" disabled={step === 0 || busy} onClick={() => setStep((s) => s - 1)}><ChevronLeft size={16} />Back</button><button className="btn-primary" onClick={next} disabled={busy}>{busy ? 'Working…' : step === 7 ? 'Run reconciliation' : step === 3 ? 'Create job & continue' : 'Continue'}<ChevronRight size={16} /></button></div>}
  </div>;
}
