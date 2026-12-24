import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, PlusCircle, History, GitCompare, Database, CircleHelp, Settings, LogOut, Menu, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const links = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/reconcile', label: 'New reconciliation', icon: PlusCircle },
  { to: '/jobs', label: 'Reconciliation history', icon: History },
  { to: '/discrepancies', label: 'Discrepancies', icon: GitCompare },
  { to: '/samples', label: 'Sample datasets', icon: Database },
];
const secondary = [
  { to: '/help', label: 'Help & docs', icon: CircleHelp },
  { to: '/settings', label: 'Account settings', icon: Settings },
];

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const cls = ({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`;
  const doLogout = async () => { await logout(); navigate('/login'); };
  const sidebar = <div className="flex h-full flex-col bg-white">
    <div className="flex h-[72px] items-center gap-3 border-b border-slate-100 px-6"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white"><GitCompare size={20} /></span><div><p className="text-base font-extrabold leading-tight text-brand-900">ReconcileIQ</p><p className="text-[10px] font-semibold uppercase tracking-widest text-plum-500">data quality</p></div></div>
    <div className="flex-1 overflow-y-auto px-4 py-5"><p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Workspace</p>{links.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={cls} onClick={() => setOpen(false)}><Icon size={18} />{label}</NavLink>)}
      <div className="my-5 border-t border-slate-100" /><p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">Resources</p>{secondary.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className={cls} onClick={() => setOpen(false)}><Icon size={18} />{label}</NavLink>)}
    </div>
    <div className="border-t border-slate-100 p-4"><div className="mb-3 rounded-xl bg-brand-50 p-3 text-xs text-brand-700"><ShieldCheck size={16} className="mb-1" /><p className="font-semibold">CSV files stay in memory</p><p className="mt-1 text-brand-700/70">Only parsed records are stored.</p></div><button onClick={doLogout} className={`${cls({ isActive: false })} w-full`}><LogOut size={18} />Sign out</button></div>
  </div>;

  return <div className="min-h-screen">
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 lg:block">{sidebar}</aside>
    {open && <div className="fixed inset-0 z-40 bg-brand-900/40 lg:hidden" onClick={() => setOpen(false)}><div className="h-full w-64" onClick={(e) => e.stopPropagation()}>{sidebar}</div></div>}
    <div className="lg:pl-64">
      <header className="sticky top-0 z-30 flex h-[72px] items-center gap-3 border-b border-slate-200 bg-white/90 px-5 backdrop-blur sm:px-8"><button className="btn-outline !px-2 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
        <div className="ml-auto flex items-center gap-3"><span className="hidden text-right sm:block"><span className="block text-sm font-semibold text-brand-900">{user?.name}</span><span className="block text-xs muted">{user?.email}</span></span><span className="grid h-9 w-9 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">{user?.name?.[0]?.toUpperCase()}</span></div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8"><Outlet /></main>
      <footer className="px-8 pb-8 text-center text-xs muted">ReconcileIQ · fictional demo datasets · CSV only</footer>
    </div>
  </div>;
}
