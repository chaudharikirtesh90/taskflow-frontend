import { Check, LoaderCircle, RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import api from '../lib/api';

type Item = { _id: string; title: string; description: string; project?: { _id: string; name: string }; assignee?: { name: string; email: string }; createdBy?: { name: string }; approval?: { submittedAt?: string } };
export default function Approvals() {
  const [items, setItems] = useState<Item[]>([]);
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const load = useCallback(async () => {
    try { const response = await api.get('/approvals'); setItems(response.data.tasks); setError(''); }
    catch (e: any) { setError(e.response?.data?.message || 'Unable to load approvals.'); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const decide = async (id: string, decision: 'APPROVE' | 'REJECT') => {
    if (decision === 'REJECT' && !feedback[id]?.trim()) { setError('Add a short reason before rejecting a task.'); return; }
    setBusy(id); setError('');
    try { await api.post('/approvals/' + id + '/decision', { decision, feedback: feedback[id]?.trim() || '' }); await load(); }
    catch (e: any) { setError(e.response?.data?.message || 'Unable to update approval.'); }
    finally { setBusy(''); }
  };
  return <main className="mx-auto max-w-5xl p-4 sm:p-6 lg:p-8">
    <h1 className="text-3xl font-semibold tracking-tight">Task approvals</h1>
    <p className="mt-2 text-sm text-slate-500">Review submitted work from your organization.</p>
    {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    <section className="mt-6 space-y-3">{items.map((task) => <article key={task._id} className="rounded-xl border bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{task.title}</h2><p className="mt-1 text-sm text-slate-500">{task.project?.name} · {task.assignee?.name || task.createdBy?.name}</p>{task.approval?.submittedAt && <p className="mt-1 text-xs text-slate-400">Submitted {new Date(task.approval.submittedAt).toLocaleString()}</p>}</div><a href={'/projects/' + task.project?._id} className="text-sm font-medium hover:underline">Open project</a></div>
      {task.description && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">{task.description}</p>}
      <label className="mt-4 block text-xs font-medium text-slate-600">Feedback<textarea rows={2} maxLength={1000} value={feedback[task._id] || ''} onChange={(e) => setFeedback((f) => ({ ...f, [task._id]: e.target.value }))} placeholder="Required when requesting changes" className="mt-1 w-full resize-y rounded-lg border p-2 text-sm" /></label>
      <div className="mt-3 flex justify-end gap-2"><button disabled={busy === task._id} onClick={() => decide(task._id, 'REJECT')} className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm text-rose-700 disabled:opacity-50">{busy === task._id ? <LoaderCircle size={15} className="animate-spin" /> : <RotateCcw size={15} />}Request changes</button><button disabled={busy === task._id} onClick={() => decide(task._id, 'APPROVE')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-2 text-sm text-white disabled:opacity-50"><Check size={15} />Approve</button></div>
    </article>)}
    {!items.length && <div className="rounded-xl border bg-white p-8 text-center text-sm text-slate-500"><X className="mx-auto mb-2" size={18} />No tasks are waiting for approval.</div>}</section>
  </main>;
}
