import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../lib/api';

type UserRow = { _id: string; name: string; email: string; role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE'; isActive: boolean };
export default function Admin() {
  const { user } = useAuth();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [action, setAction] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try { const [u, l] = await Promise.all([api.get('/users', { params: { scope: 'organization' } }), api.get('/activity', { params: { scope: 'organization', action: action || undefined, limit: 50 } })]); setUsers(u.data.users); setLogs(l.data.logs); setError(''); }
    catch (e: any) { setError(e.response?.data?.message || 'Unable to load organization data'); }
    finally { setLoading(false); }
  }, [action]);
  useEffect(() => { load(); }, [load]);
  const isAdmin = user?.role === 'ADMIN';
  const act = async (fn: () => Promise<unknown>) => { try { await fn(); await load(); } catch (e: any) { setError(e.response?.data?.message || 'Action failed'); } };
  if (loading) return <main className="p-8 text-sm text-slate-500">Loading organization users…</main>;
  return <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
    <h1 className="text-3xl font-semibold">User management</h1><p className="mt-2 text-sm text-slate-500">Only accounts in your organization are listed here.</p>
    {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
    <section className="mt-6 overflow-x-auto rounded-xl border bg-white"><table className="w-full text-left text-sm"><thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">User</th><th className="p-3">Role</th><th className="p-3">Status</th><th className="p-3" /></tr></thead>
      <tbody className="divide-y">{users.map((u) => { const self = u._id === user?._id; return <tr key={u._id}><td className="p-3"><p className="font-medium">{u.name}</p><p className="text-xs text-slate-500">{u.email}</p></td>
        <td className="p-3">{isAdmin ? <select disabled={self} value={u.role} onChange={(e) => act(() => api.patch('/admin/users/' + u._id, { role: e.target.value }))} className="rounded border px-2 py-1 text-xs disabled:opacity-50"><option>EMPLOYEE</option><option>MANAGER</option><option>ADMIN</option></select> : <span className="text-xs">{u.role}</span>}</td>
        <td className="p-3"><span className={u.isActive ? 'rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700' : 'rounded-full bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700'}>{u.isActive ? 'Active' : 'Disabled'}</span></td>
        <td className="p-3 text-right">{isAdmin && <button disabled={self} onClick={() => act(() => api.patch('/admin/users/' + u._id, { isActive: !u.isActive }))} className="text-xs font-medium hover:underline disabled:opacity-40">{u.isActive ? 'Disable' : 'Enable'}</button>}</td></tr>; })}</tbody></table></section>
    <div className="mt-8 flex items-center justify-between gap-3"><div><h2 className="text-xl font-semibold">Organization activity</h2><p className="mt-1 text-sm text-slate-500">Audit events are scoped to this organization.</p></div><select value={action} onChange={(e) => setAction(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">All events</option>{['AUTH_LOGIN', 'AUTH_LOGIN_FAILED', 'AUTH_LOGOUT', 'AUTH_REGISTER', 'PROJECT_CREATE', 'PROJECT_DELETE', 'PROJECT_MEMBER_ADD', 'PROJECT_MEMBER_ROLE_CHANGE', 'TASK_CREATE', 'TASK_SUBMIT', 'TASK_APPROVE', 'TASK_REJECT', 'ADMIN_USER_UPDATE'].map((a) => <option key={a}>{a}</option>)}</select></div>
    <section className="mt-3 overflow-x-auto rounded-xl border bg-white"><table className="w-full text-left text-sm"><thead className="border-b bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="p-3">Time</th><th className="p-3">Event</th><th className="p-3">Actor</th><th className="p-3">Target</th><th className="p-3">IP</th></tr></thead>
      <tbody className="divide-y">{logs.map((l) => <tr key={l._id}><td className="p-3 text-xs text-slate-500">{new Date(l.createdAt).toLocaleString()}</td><td className="p-3 font-mono text-xs">{l.action}</td><td className="p-3 text-xs">{l.actor?.email ?? l.metadata?.email ?? '—'}</td><td className="p-3 text-xs text-slate-500">{l.targetType} {l.targetId?.slice(-6)}</td><td className="p-3 text-xs text-slate-500">{l.ip}</td></tr>)}{!logs.length && <tr><td className="p-4 text-slate-500" colSpan={5}>No events.</td></tr>}</tbody></table></section>
  </main>;
}
