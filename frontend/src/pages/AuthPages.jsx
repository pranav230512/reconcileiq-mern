import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { GitCompare, ArrowRight, Table2 } from 'lucide-react';
import api, { messageOf } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorBox } from '../components/UI.jsx';

function Shell({ title, subtitle, children, footer }) {
  return <div className="grid min-h-screen lg:grid-cols-2">
    <div className="hidden flex-col justify-between bg-brand-900 p-12 text-white lg:flex">
      <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-500"><GitCompare size={22} /></span><span className="text-lg font-extrabold">ReconcileIQ</span></div>
      <div className="max-w-lg"><p className="mb-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-purple-200">DATA QUALITY WORKSPACE</p><h1 className="text-4xl font-extrabold leading-tight">Find the differences. Resolve the inconsistencies.</h1><p className="mt-5 text-brand-100/80">Compare two CSV datasets, review every mismatch, and track resolution — without spreadsheets.</p>
        <div className="mt-9 grid grid-cols-2 gap-3 text-xs">{['Missing records', 'Duplicate IDs', 'Field mismatches', 'Resolution history'].map((t) => <div key={t} className="flex items-center gap-2 rounded-xl bg-white/5 p-3"><Table2 size={15} className="text-purple-300" />{t}</div>)}</div>
      </div>
      <p className="text-xs text-brand-200/60">Fictional sample data. Safe for classroom demonstrations.</p>
    </div>
    <div className="flex items-center justify-center bg-white px-5 py-12"><div className="w-full max-w-md">
      <div className="mb-8 flex items-center gap-2 lg:hidden"><span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white"><GitCompare size={20} /></span><span className="font-extrabold text-brand-900">ReconcileIQ</span></div>
      <div className="card p-8"><h2 className="text-2xl font-extrabold text-brand-900">{title}</h2><p className="mt-1 text-sm muted">{subtitle}</p><div className="mt-6">{children}</div></div>
      <div className="mt-5 text-center text-sm muted">{footer}</div>
    </div></div>
  </div>;
}

export function LoginPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const [error, setError] = useState(''); const { login, user } = useAuth(); const navigate = useNavigate();
  if (user) return <Navigate to="/dashboard" replace />;
  const submit = async (d) => { setError(''); try { await login(d.email, d.password); navigate('/dashboard'); } catch (e) { setError(messageOf(e)); } };
  return <Shell title="Welcome back" subtitle="Sign in to your reconciliation workspace." footer={<>No account yet? <Link className="font-semibold text-brand-600 hover:underline" to="/register">Create one</Link></>}>
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate><ErrorBox message={error} />
      <div><label className="label" htmlFor="email">Email address</label><input id="email" type="email" className="input" autoComplete="email" placeholder="you@example.com" {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' } })} />{errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}</div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" className="input" autoComplete="current-password" placeholder="Your password" {...register('password', { required: 'Password is required' })} />{errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}</div>
      <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}<ArrowRight size={16} /></button>
    </form>
    <p className="mt-5 rounded-xl bg-brand-50 p-3 text-xs text-brand-700">Register a free local account to try the full workflow with fictional sample data.</p>
  </Shell>;
}

export function RegisterPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();
  const [error, setError] = useState(''); const { register: signup, user } = useAuth(); const navigate = useNavigate();
  if (user) return <Navigate to="/dashboard" replace />;
  const submit = async (d) => { setError(''); try { await signup(d.name, d.email, d.password); navigate('/dashboard'); } catch (e) { setError(messageOf(e)); } };
  return <Shell title="Create your account" subtitle="Start reconciling datasets in minutes." footer={<>Already registered? <Link className="font-semibold text-brand-600 hover:underline" to="/login">Sign in</Link></>}>
    <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate><ErrorBox message={error} />
      <div><label className="label" htmlFor="name">Full name</label><input id="name" className="input" autoComplete="name" placeholder="Riya Bose" {...register('name', { required: 'Name is required', minLength: 2 })} />{errors.name && <p className="mt-1 text-xs text-rose-600">Use at least 2 characters</p>}</div>
      <div><label className="label" htmlFor="email">Email address</label><input id="email" type="email" className="input" autoComplete="email" placeholder="you@example.com" {...register('email', { required: true, pattern: /^\S+@\S+\.\S+$/ })} />{errors.email && <p className="mt-1 text-xs text-rose-600">Enter a valid email</p>}</div>
      <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" className="input" autoComplete="new-password" placeholder="Minimum 8 characters" {...register('password', { required: true, minLength: 8 })} />{errors.password && <p className="mt-1 text-xs text-rose-600">Use at least 8 characters</p>}</div>
      <button className="btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Creating…' : 'Create account'}<ArrowRight size={16} /></button>
    </form>
  </Shell>;
}
