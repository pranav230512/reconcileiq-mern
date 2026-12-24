import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { UserRound, KeyRound, LogOut } from 'lucide-react';
import api, { messageOf } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PageHeader, ErrorBox, Toast, useToast } from '../components/UI.jsx';

export default function Settings() {
  const { user, refresh, logout } = useAuth(); const navigate = useNavigate();
  const [error, setError] = useState(''); const [toast, notify, clearToast] = useToast();
  const profile = useForm({ defaultValues: { name: user?.name || '' } }); const pass = useForm();
  const saveProfile = async (d) => { setError(''); try { await api.patch('/auth/profile', d); await refresh(); notify('Profile updated'); } catch (e) { setError(messageOf(e)); } };
  const savePass = async (d) => { setError(''); try { await api.patch('/auth/password', d); pass.reset(); notify('Password changed'); } catch (e) { setError(messageOf(e)); } };
  return <div className="mx-auto max-w-3xl space-y-5">
    <PageHeader eyebrow="Account" title="Settings" description="Manage your profile, password and session." />
    <ErrorBox message={error} />
    <div className="card p-6"><h2 className="flex items-center gap-2 font-bold text-brand-900"><UserRound size={18} />Profile</h2><form className="mt-4 space-y-4" onSubmit={profile.handleSubmit(saveProfile)}><div><label className="label" htmlFor="sname">Name</label><input id="sname" className="input" {...profile.register('name', { required: true, minLength: 2 })} /></div><div><label className="label" htmlFor="semail">Email</label><input id="semail" className="input" value={user?.email || ''} disabled /></div><button className="btn-primary">Save profile</button></form></div>
    <div className="card p-6"><h2 className="flex items-center gap-2 font-bold text-brand-900"><KeyRound size={18} />Change password</h2><form className="mt-4 space-y-4" onSubmit={pass.handleSubmit(savePass)}><div><label className="label" htmlFor="current">Current password</label><input id="current" type="password" className="input" {...pass.register('currentPassword', { required: true })} /></div><div><label className="label" htmlFor="newpass">New password</label><input id="newpass" type="password" className="input" {...pass.register('newPassword', { required: true, minLength: 8 })} /></div><button className="btn-primary">Update password</button></form></div>
    <div className="card flex items-center justify-between p-6"><div><h2 className="font-bold text-brand-900">Sign out</h2><p className="text-sm muted">End your session on this device.</p></div><button className="btn-outline" onClick={async () => { await logout(); navigate('/login'); }}><LogOut size={16} />Sign out</button></div>
    <Toast toast={toast} onClose={clearToast} />
  </div>;
}
