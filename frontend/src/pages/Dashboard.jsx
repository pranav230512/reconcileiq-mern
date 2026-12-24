import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid, LineChart, Line } from 'recharts';
import { FolderOpen, Rows3, CheckCheck, AlertTriangle, CircleMinus, Copy, Clock3, Plus, ArrowRight } from 'lucide-react';
import api, { messageOf } from '../services/api.js';
import { Loading, ErrorBox, StatCard, StatusTag, EmptyState, PageHeader } from '../components/UI.jsx';

export default function Dashboard() {
  const [data, setData] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.get('/dashboard').then((r) => setData(r.data)).catch((e) => setError(messageOf(e))); }, []);
  if (error && !data) return <ErrorBox message={error} />;
  if (!data) return <Loading />;
  return <div className="space-y-6">
    <PageHeader eyebrow="Workspace overview" title="Hello — here's your data quality snapshot" description="Every number below is calculated from completed reconciliation jobs."
      action={<Link to="/reconcile" className="btn-primary"><Plus size={17} />New reconciliation</Link>} />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Total jobs" value={data.totalJobs} icon={FolderOpen} />
      <StatCard label="Records compared" value={data.totalRecordsCompared} icon={Rows3} color="purple" />
      <StatCard label="Matched records" value={data.matchedRecords} icon={CheckCheck} color="green" />
      <StatCard label="Mismatched records" value={data.mismatchedRecords} icon={AlertTriangle} color="orange" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Missing records" value={data.missingRecords} icon={CircleMinus} color="red" />
      <StatCard label="Duplicate identifiers" value={data.duplicateRecords} icon={Copy} color="orange" />
      <StatCard label="Pending discrepancies" value={data.pendingDiscrepancies} icon={Clock3} color="red" />
      <StatCard label="Resolved discrepancies" value={data.resolvedDiscrepancies} icon={CheckCheck} color="green" />
    </div>
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <div className="card p-6"><h2 className="font-bold text-brand-900">Reconciliation history</h2><p className="text-xs muted">Match rate of completed jobs over time</p>
        {data.history.length === 0 ? <EmptyState title="No history yet" description="Complete a reconciliation to see the trend." /> : <ResponsiveContainer width="100%" height={240}><LineChart data={data.history}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} /><XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #c7d2fe' }} /><Line type="monotone" dataKey="matchRate" stroke="#4f46e5" strokeWidth={3} dot={{ fill: '#a855f7', r: 4 }} name="Match rate %" /></LineChart></ResponsiveContainer>}
      </div>
      <div className="card p-6"><h2 className="font-bold text-brand-900">Comparison outcomes</h2><p className="text-xs muted">All jobs in your account</p>
        <div className="flex items-center gap-3"><ResponsiveContainer width="55%" height={210}><PieChart><Pie data={data.outcomes} dataKey="value" nameKey="name" innerRadius={48} outerRadius={72} paddingAngle={3}>{['#10b981', '#f59e0b', '#f43f5e', '#fdba74'].map((c) => <Cell key={c} fill={c} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
          <div className="flex-1 space-y-2 text-xs">{data.outcomes.map((o, i) => <div key={o.name} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: ['#10b981', '#f59e0b', '#f43f5e', '#fdba74'][i] }} /><span className="muted">{o.name}</span><b className="ml-auto tabular-nums">{o.value}</b></div>)}</div></div>
      </div>
    </div>
    <div className="card p-6"><h2 className="mb-1 font-bold text-brand-900">Resolution progress</h2><p className="text-xs muted">Discrepancy statuses across all jobs</p><div className="mt-4 space-y-3">{data.discrepancyStatuses.map((s) => <div key={s.name} className="flex items-center gap-3"><span className="w-24 text-xs muted">{s.name}</span><div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500" style={{ width: `${data.pendingDiscrepancies + data.resolvedDiscrepancies ? (s.value / (data.pendingDiscrepancies + data.resolvedDiscrepancies)) * 100 : 0}%` }} /></div><b className="w-10 text-right text-sm tabular-nums">{s.value}</b></div>)}</div></div>
    <div className="card overflow-hidden"><div className="flex items-center justify-between px-6 py-4"><div><h2 className="font-bold text-brand-900">Recent activity</h2><p className="text-xs muted">Open a job to review its report</p></div><Link to="/jobs" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600">View all <ArrowRight size={15} /></Link></div>
      {data.recentJobs.length === 0 ? <EmptyState title="No jobs yet" description="Create a reconciliation from uploaded CSVs or sample data." action={<Link className="btn-primary" to="/reconcile">New reconciliation</Link>} /> : <div className="overflow-x-auto"><table className="w-full min-w-[560px]"><thead><tr className="bg-slate-50"><th className="th">Job</th><th className="th">Status</th><th className="th">Match rate</th><th className="th">Created</th></tr></thead><tbody>{data.recentJobs.map((j) => <tr key={j.id}><td className="td font-semibold">{j.name}</td><td className="td"><StatusTag status={j.status} /></td><td className="td font-semibold tabular-nums">{j.matchRate === null ? '—' : `${j.matchRate}%`}</td><td className="td muted">{new Date(j.createdAt).toLocaleDateString()}</td></tr>)}</tbody></table></div>}
    </div>
    <div className="card p-6"><h2 className="mb-3 font-bold text-brand-900">Record counts by outcome</h2><ResponsiveContainer width="100%" height={200}><BarChart data={data.outcomes}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11 }} tickLine={false} /><YAxis tick={{ fontSize: 11 }} tickLine={false} /><Tooltip contentStyle={{ borderRadius: 12 }} /><Bar dataKey="value" fill="#6366f1" radius={[6, 6, 0, 0]} name="Records" /></BarChart></ResponsiveContainer></div>
  </div>;
}
