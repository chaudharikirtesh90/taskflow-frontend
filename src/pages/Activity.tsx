import { useCallback, useEffect, useState } from 'react';
import api from '../lib/api';

type Log = { _id: string; action: string; targetType?: string; targetId?: string; createdAt: string };
export default function Activity() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { const r = await api.get('/activity', { params: { limit: 50 } }); setLogs(r.data.logs); setError(''); }
    catch (e: any) { setError(e.response?.data?.message || 'Unable to load activity.'); }
  }, []);
  useEffect(() => { load(); }, [load]);
  return <main className="mx-auto max-w-4xl p-4 sm:p-6 lg:p-8"><h1 className="text-3xl font-semibold">My activity</h1><p className="mt-2 text-sm text-slate-500">Recent security and task events performed by your account.</p>
    {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
    <section className="mt-6 divide-y rounded-xl border bg-white">{logs.map((log) => <article key={log._id} className="flex flex-wrap items-center justify-between gap-2 p-4"><div><p className="font-mono text-xs font-medium text-slate-800">{log.action}</p><p className="mt-1 text-xs text-slate-500">{log.targetType || 'Account'} {log.targetId ? '· ' + log.targetId.slice(-6) : ''}</p></div><time className="text-xs text-slate-400">{new Date(log.createdAt).toLocaleString()}</time></article>)}{!logs.length && <p className="p-5 text-sm text-slate-500">No activity yet.</p>}</section>
  </main>;
}
