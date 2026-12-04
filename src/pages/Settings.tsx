import { useCallback, useEffect, useState } from 'react';
import { BellRing, LockKeyhole, Shield, Trash2, Upload, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

type Session = { _id: string; userAgent: string; ip: string; current: boolean; lastUsedAt: string; expiresAt: string };
type Hook = { _id: string; name: string; event: string; enabled: boolean; createdAt: string };
type Msg = { type: 'ok' | 'err'; text: string } | null;
const errText = (e: any, fallback: string) => e.response?.data?.errors?.[0]?.message || e.response?.data?.message || fallback;
const input = 'mt-2 w-full rounded-lg border px-3 py-2.5 text-sm outline-none transition focus:border-slate-400';

export default function Settings() {
  const { user, setUser, logout } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name ?? '');
  const [profileMsg, setProfileMsg] = useState<Msg>(null);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [pwMsg, setPwMsg] = useState<Msg>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sessionMsg, setSessionMsg] = useState('');
  const [avatarMsg, setAvatarMsg] = useState<Msg>(null);
  const [hooks, setHooks] = useState<Hook[]>([]);
  const [hookName, setHookName] = useState('');
  const [hookEvent, setHookEvent] = useState('task.submitted');
  const [hookMessage, setHookMessage] = useState('');
  const [hookSecret, setHookSecret] = useState('');
  const canManageHooks = user?.role === 'ADMIN' || user?.role === 'MANAGER';

  const loadSessions = useCallback(async () => {
    try { const response = await api.get('/auth/sessions'); setSessions(response.data.sessions); } catch { setSessions([]); }
  }, []);
  const loadHooks = useCallback(async () => {
    try { const response = await api.get('/webhooks'); setHooks(response.data.webhooks); } catch { setHooks([]); }
  }, []);
  useEffect(() => { loadSessions(); if (canManageHooks) loadHooks(); }, [loadSessions, loadHooks, canManageHooks]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault(); setProfileMsg(null);
    try { const r = await api.patch('/users/me', { name: name.trim() }); setUser(r.data.user); setProfileMsg({ type: 'ok', text: 'Profile updated.' }); }
    catch (err) { setProfileMsg({ type: 'err', text: errText(err, 'Unable to update profile') }); }
  };
  const uploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const data = new FormData(); data.append('file', file); setAvatarMsg(null);
    try { const r = await api.post('/files', data); setUser(r.data.user); setAvatarMsg({ type: 'ok', text: 'Profile image uploaded.' }); }
    catch (err) { setAvatarMsg({ type: 'err', text: errText(err, 'Unable to upload profile image') }); }
    finally { e.target.value = ''; }
  };
  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault(); setPwMsg(null);
    try { await api.patch('/users/me/password', pw); setPwMsg({ type: 'ok', text: 'Password changed. Your sessions were revoked.' }); setPw({ currentPassword: '', newPassword: '' }); await logout(); navigate('/login', { replace: true }); }
    catch (err) { setPwMsg({ type: 'err', text: errText(err, 'Unable to change password') }); }
  };
  const revoke = async (s: Session) => {
    setSessionMsg('');
    try {
      await api.delete('/auth/sessions', { data: { sessionId: s._id } });
      if (s.current) { window.dispatchEvent(new Event('taskflow:unauthorized')); navigate('/login', { replace: true }); }
      else { setSessionMsg('Session revoked.'); await loadSessions(); }
    } catch (e) { setSessionMsg(errText(e, 'Unable to revoke session.')); }
  };
  const createHook = async (e: React.FormEvent) => {
    e.preventDefault(); setHookMessage('');
    try { const r = await api.post('/webhooks', { name: hookName, event: hookEvent }); setHookSecret(r.data.secret); setHookName(''); await loadHooks(); }
    catch (e) { setHookMessage(errText(e, 'Unable to create webhook.')); }
  };
  const actHook = async (id: string, action: 'test' | 'toggle' | 'delete', enabled?: boolean) => {
    try {
      if (action === 'test') { await api.patch('/webhooks/' + id, { test: true }); setHookMessage('Test event sent to the local receiver.'); }
      if (action === 'toggle') await api.patch('/webhooks/' + id, { enabled });
      if (action === 'delete') await api.delete('/webhooks/' + id);
      await loadHooks();
    } catch (e) { setHookMessage(errText(e, 'Webhook action failed.')); }
  };
  const banner = (m: Msg) => m && <p role="status" className={m.type === 'ok' ? 'mt-3 text-sm text-emerald-700' : 'mt-3 text-sm text-red-700'}>{m.text}</p>;
  const card = 'mt-6 rounded-xl border bg-white p-5 shadow-sm sm:p-6';

  return <main className="mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
    <h1 className="text-3xl font-semibold tracking-tight">Profile and security</h1>
    <p className="mt-2 text-sm text-slate-500">Update your details, protect your sessions, and manage local webhook tests.</p>
    <form onSubmit={saveProfile} className={card}>
      <div className="flex items-center gap-3"><UserRound size={19} /><div><h2 className="font-semibold">Profile</h2><p className="text-sm text-slate-500">{user?.role} · organization member</p></div></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">Full name<input value={name} onChange={(e) => setName(e.target.value)} minLength={2} maxLength={80} required className={input} /></label><label className="block text-sm font-medium">Email<input value={user?.email ?? ''} disabled className={input + ' bg-slate-50 text-slate-500'} /></label></div>
      {banner(profileMsg)}<div className="mt-5 flex justify-end border-t pt-4"><button disabled={name.trim() === user?.name} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Save profile</button></div>
    </form>
    <section className={card}><div className="flex items-center gap-3"><Upload size={19} /><div><h2 className="font-semibold">Profile image</h2><p className="text-sm text-slate-500">PNG or JPEG, maximum 5 MB. The server checks file signatures.</p></div></div><label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium"><Upload size={15} />Choose image<input type="file" accept="image/png,image/jpeg" onChange={uploadAvatar} className="sr-only" /></label>{banner(avatarMsg)}</section>
    <form onSubmit={changePassword} className={card}>
      <div className="flex items-center gap-3"><LockKeyhole size={19} /><div><h2 className="font-semibold">Change password</h2><p className="text-sm text-slate-500">10 or more characters, maximum 72 UTF-8 bytes. All refresh sessions are revoked.</p></div></div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">Current password<input type="password" autoComplete="current-password" required maxLength={72} value={pw.currentPassword} onChange={(e) => setPw((v) => ({ ...v, currentPassword: e.target.value }))} className={input} /></label><label className="block text-sm font-medium">New password<input type="password" autoComplete="new-password" required maxLength={72} value={pw.newPassword} onChange={(e) => setPw((v) => ({ ...v, newPassword: e.target.value }))} className={input} /></label></div>
      {banner(pwMsg)}<div className="mt-5 flex justify-end border-t pt-4"><button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white">Update password</button></div>
    </form>
    <section className={card}><div className="flex items-center gap-3"><Shield size={19} /><div><h2 className="font-semibold">Active sessions</h2><p className="text-sm text-slate-500">Revoke devices you no longer use.</p></div></div>
      {sessionMsg && <p role="status" className="mt-3 text-sm text-emerald-700">{sessionMsg}</p>}<div className="mt-4 divide-y">{sessions.map((s) => <div key={s._id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-sm font-medium">{s.current ? 'This session' : 'Other session'}</p><p className="mt-1 text-xs text-slate-500">{s.userAgent || 'Unknown device'} · {s.ip || 'unknown IP'} · Active {new Date(s.lastUsedAt).toLocaleString()}</p></div><button onClick={() => revoke(s)} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-medium text-rose-700"><Trash2 size={14} />Revoke</button></div>)}{!sessions.length && <p className="py-4 text-sm text-slate-500">No active sessions found.</p>}</div>
    </section>
    {canManageHooks && <section className={card}><div className="flex items-center gap-3"><BellRing size={19} /><div><h2 className="font-semibold">Local webhooks</h2><p className="text-sm text-slate-500">Deliveries are pinned to the isolated loopback test receiver.</p></div></div>
      <form onSubmit={createHook} className="mt-4 flex flex-wrap gap-2"><input required minLength={2} maxLength={80} value={hookName} onChange={(e) => setHookName(e.target.value)} placeholder="Webhook name" className="min-w-40 flex-1 rounded-lg border px-3 py-2 text-sm" /><select value={hookEvent} onChange={(e) => setHookEvent(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="task.submitted">Task submitted</option><option value="task.approved">Task approved</option><option value="task.rejected">Task rejected</option></select><button className="rounded-lg bg-slate-900 px-3 py-2 text-sm text-white">Add webhook</button></form>
      {hookSecret && <div role="status" className="mt-3 break-all rounded-lg bg-amber-50 p-3 text-xs text-amber-900">Signing secret shown once. Save it securely: <code>{hookSecret}</code><button onClick={() => setHookSecret('')} className="ml-2 underline">Dismiss</button></div>}
      {hookMessage && <p className="mt-3 text-sm text-slate-600">{hookMessage}</p>}
      <div className="mt-4 divide-y">{hooks.map((h) => <div key={h._id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-medium">{h.name}</p><p className="text-xs text-slate-500">{h.event} · {h.enabled ? 'Enabled' : 'Disabled'}</p></div><div className="flex gap-2"><button onClick={() => actHook(h._id, 'test')} className="rounded-lg border px-3 py-2 text-xs">Send test</button><button onClick={() => actHook(h._id, 'toggle', !h.enabled)} className="rounded-lg border px-3 py-2 text-xs">{h.enabled ? 'Disable' : 'Enable'}</button><button onClick={() => actHook(h._id, 'delete')} aria-label={'Delete ' + h.name} className="rounded-lg border px-3 py-2 text-xs text-rose-700"><Trash2 size={14} /></button></div></div>)}{!hooks.length && <p className="py-4 text-sm text-slate-500">No local webhooks configured.</p>}</div>
    </section>}
  </main>;
}
