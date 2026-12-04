import { ArrowLeft, Check, Download, Eye, Loader2, MessageSquare, Paperclip, Pencil, Plus, Search, Trash2, UserPlus, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import api from "../lib/api";
import { getSocket } from "../lib/socket";
import { useAuth } from "../context/AuthContext";

type Role = "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
type Member = { user: { _id: string; name: string; email: string }; role: Role };
type Project = { _id: string; name: string; description: string; status: string; priority: string; dueDate: string | null; members: Member[]; progress: number };
type Task = { _id: string; title: string; description: string; status: "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "SUBMITTED" | "DONE"; priority: "LOW" | "MEDIUM" | "HIGH"; dueDate?: string; assignee?: { _id: string; name: string } };
type Comment = { _id: string; body: string; author: { _id: string; name: string }; createdAt: string };
type Attachment = { _id: string; name: string; mimeType: string; size: number; createdAt: string; uploader: string };
const columns: { key: Task["status"]; label: string }[] = [{ key: "TODO", label: "To do" }, { key: "IN_PROGRESS", label: "In progress" }, { key: "SUBMITTED", label: "Submitted" }, { key: "IN_REVIEW", label: "In review" }, { key: "DONE", label: "Done" }];
const pStyle = { LOW: "bg-slate-100 text-slate-600", MEDIUM: "bg-amber-50 text-amber-700", HIGH: "bg-rose-50 text-rose-700" };
const canWrite = (r: Role | null) => r === "MEMBER" || r === "ADMIN" || r === "OWNER";
const canManage = (r: Role | null) => r === "ADMIN" || r === "OWNER";
const msg = (e: any, f: string) => e.response?.data?.errors?.[0]?.message || e.response?.data?.message || f;

export default function ProjectDetails() {
  const { projectId } = useParams(); const navigate = useNavigate(); const { user } = useAuth();
  const [project, setProject] = useState<Project | null>(null); const [viewerRole, setViewerRole] = useState<Role | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]); const [error, setError] = useState(""); const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(""); const [priority, setPriority] = useState("");
  const [newTask, setNewTask] = useState({ title: "", priority: "MEDIUM", assignee: "", dueDate: "" }); const [taskError, setTaskError] = useState(""); const [creating, setCreating] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null); const expandedRef = useRef<string | null>(null);
  const [comments, setComments] = useState<Record<string, Comment[]>>({}); const [draft, setDraft] = useState(""); const [editing, setEditing] = useState<{ id: string; body: string } | null>(null);
  const [attachments, setAttachments] = useState<Record<string, Attachment[]>>({}); const [preview, setPreview] = useState<string | null>(null);
  const [showMembers, setShowMembers] = useState(false); const [mq, setMq] = useState(""); const [mResults, setMResults] = useState<{ _id: string; name: string; email: string }[]>([]); const [mRole, setMRole] = useState<Role>("MEMBER");
  const [dragId, setDragId] = useState<string | null>(null);
  const filt = useRef({ search, priority }); filt.current = { search, priority };

  const load = useCallback(async () => {
    try {
      const [p, t] = await Promise.all([api.get(`/projects/${projectId}`), api.get(`/projects/${projectId}/tasks`, { params: { search: filt.current.search || undefined, priority: filt.current.priority || undefined } })]);
      setProject(p.data.project); setViewerRole(p.data.viewerRole); setTasks(t.data.tasks); setError("");
    } catch (e: any) { setError(msg(e, "Unable to load project")); } finally { setLoading(false); }
  }, [projectId]);

  const loadComments = useCallback(async (taskId: string) => {
    try { const r = await api.get(`/projects/${projectId}/tasks/${taskId}/comments`); setComments((c) => ({ ...c, [taskId]: r.data.comments })); } catch { /* panel stays empty */ }
  }, [projectId]);
  const loadAttachments = useCallback(async (taskId: string) => {
    try { const r = await api.get(`/files/projects/${projectId}/tasks/${taskId}/attachments`); setAttachments((f) => ({ ...f, [taskId]: r.data.files })); } catch { /* panel stays available */ }
  }, [projectId]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load, search, priority]);

  useEffect(() => {
    const socket = getSocket(); if (!socket || !projectId) return;
    const join = () => socket.emit("project:join", projectId);
    join(); socket.on("connect", join);
    const refresh = () => load();
    const onComment = (p: { taskId: string }) => { load(); if (p.taskId === expandedRef.current) loadComments(p.taskId); };
    const gone = () => navigate("/projects", { replace: true });
    const evs: [string, (...a: any[]) => void][] = [["task:created", refresh], ["task:updated", refresh], ["task:deleted", refresh], ["project:updated", refresh], ["project:deleted", gone], ["comment:created", onComment], ["comment:updated", onComment], ["comment:deleted", onComment]];
    evs.forEach(([e, f]) => socket.on(e, f));
    return () => { socket.emit("project:leave", projectId); socket.off("connect", join); evs.forEach(([e, f]) => socket.off(e, f)); };
  }, [projectId, load, loadComments, navigate]);

  useEffect(() => {
    if (mq.trim().length < 2) { setMResults([]); return; }
    const t = setTimeout(() => api.get("/users", { params: { q: mq.trim() } }).then((r) => setMResults(r.data.users.filter((u: any) => !project?.members.some((m) => m.user._id === u._id)))).catch(() => setMResults([])), 250);
    return () => clearTimeout(t);
  }, [mq, project]);

  const run = async (fn: () => Promise<unknown>, fallback: string) => { try { await fn(); setError(""); await load(); } catch (e) { setError(msg(e, fallback)); } };
  const createTask = async (e: React.FormEvent) => {
    e.preventDefault(); if (!newTask.title.trim()) return; setCreating(true); setTaskError("");
    try { await api.post(`/projects/${projectId}/tasks`, { title: newTask.title.trim(), priority: newTask.priority, assignee: newTask.assignee || undefined, dueDate: newTask.dueDate || undefined }); setNewTask({ title: "", priority: "MEDIUM", assignee: "", dueDate: "" }); await load(); }
    catch (e) { setTaskError(msg(e, "Unable to create task")); } finally { setCreating(false); }
  };
  const toggle = (id: string) => { const n = expanded === id ? null : id; setExpanded(n); expandedRef.current = n; setEditing(null); if (n && !comments[n]) loadComments(n); if (n && !attachments[n]) loadAttachments(n); };
  const submitTask = async (id: string) => { try { await api.patch(`/projects/${projectId}/tasks/${id}`, { transition: "SUBMIT" }); await load(); } catch (e) { setError(msg(e, "Unable to submit task")); } };
  const uploadAttachment = async (taskId: string, file?: File) => { if (!file) return; const data = new FormData(); data.append("file", file); try { await api.post(`/files/projects/${projectId}/tasks/${taskId}/attachments`, data); await loadAttachments(taskId); } catch (e) { setError(msg(e, "Unable to upload attachment")); } };
  const downloadAttachment = async (file: Attachment) => { try { const r = await api.get(`/files/${file._id}`, { responseType: "blob" }); const url = URL.createObjectURL(r.data); const a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); } catch (e) { setError(msg(e, "Unable to download attachment")); } };
  const viewAttachment = async (file: Attachment) => { try { const r = await api.get(`/files/${file._id}`, { params: { view: 1 }, responseType: "blob" }); setPreview(URL.createObjectURL(r.data)); } catch (e) { setError(msg(e, "Unable to view attachment")); } };
  const deleteAttachment = async (taskId: string, file: Attachment) => { try { await api.delete(`/files/${file._id}`); setAttachments((f) => ({ ...f, [taskId]: f[taskId].filter((x) => x._id !== file._id) })); } catch (e) { setError(msg(e, "Unable to delete attachment")); } };
  const closePreview = () => { if (preview) URL.revokeObjectURL(preview); setPreview(null); };
  const postComment = async (taskId: string) => { if (!draft.trim()) return; try { await api.post(`/projects/${projectId}/tasks/${taskId}/comments`, { body: draft.trim() }); setDraft(""); loadComments(taskId); } catch (e) { setError(msg(e, "Unable to add comment")); } };
  const saveComment = async (taskId: string) => { if (!editing?.body.trim()) return; try { await api.patch(`/projects/${projectId}/tasks/${taskId}/comments/${editing.id}`, { body: editing.body.trim() }); setEditing(null); loadComments(taskId); } catch (e) { setError(msg(e, "Unable to edit comment")); } };
  const delComment = async (taskId: string, id: string) => { try { await api.delete(`/projects/${projectId}/tasks/${taskId}/comments/${id}`); loadComments(taskId); } catch (e) { setError(msg(e, "Unable to delete comment")); } };

  const byCol = useMemo(() => Object.fromEntries(columns.map((c) => [c.key, tasks.filter((t) => t.status === c.key)])), [tasks]);
  if (loading) return <main className="p-8 text-sm text-slate-500">Loading project...</main>;
  if (!project) return <main className="p-8 text-sm text-red-700">{error || "Project not found"} <Link to="/projects" className="underline">Back</Link></main>;
  const owner = viewerRole === "OWNER";
  const canDeleteProject = owner || user?.role === "ADMIN";
  const roleSel = (value: Role, onChange: (r: Role) => void) => (<select value={value} onChange={(e) => onChange(e.target.value as Role)} className="rounded border px-2 py-1 text-xs"><option>VIEWER</option><option>MEMBER</option><option>ADMIN</option></select>);

  return (
    <main className="p-4 sm:p-6 lg:p-8">
      <Link to="/projects" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft size={16} />Back to projects</Link>
      <section className="mt-5 rounded-xl border bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold">{project.name}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-500">{project.description || "No description provided."}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">{[project.status.replaceAll("_", " "), `${project.priority} priority`, `${project.progress}% complete`].map((x) => <span key={x} className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">{x}</span>)}{viewerRole && <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">Your role: {viewerRole}</span>}</div>
          </div>
          <div className="flex gap-2">
            {canManage(viewerRole) && (<select value={project.status} onChange={(e) => run(() => api.patch(`/projects/${projectId}`, { status: e.target.value }), "Unable to update project")} className="rounded-lg border px-2 py-2 text-sm"><option value="PLANNING">Planning</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select>)}
            <button type="button" onClick={() => setShowMembers((v) => !v)} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><UserPlus size={16} />Members ({project.members.length})</button>
            {canDeleteProject && <button type="button" onClick={async () => { if (confirm(`Delete "${project.name}" and all its tasks?`)) { try { await api.delete(`/projects/${projectId}`); navigate("/projects", { replace: true }); } catch (e) { setError(msg(e, "Unable to delete project")); } } }} className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"><Trash2 size={16} />Delete</button>}
          </div>
        </div>
        {showMembers && (
          <div className="mt-5 border-t pt-5">
            <ul className="divide-y">{project.members.map((m) => (
              <li key={m.user._id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">{m.user.name?.charAt(0).toUpperCase()}</span><div><p className="text-sm font-medium text-slate-800">{m.user.name}</p><p className="text-xs text-slate-500">{m.user.email}</p></div></div>
                <div className="flex items-center gap-2">
                  {owner && m.role !== "OWNER" ? roleSel(m.role, (r) => run(() => api.patch(`/projects/${projectId}/members/${m.user._id}`, { role: r }), "Unable to change role")) : <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{m.role}</span>}
                  {owner && m.role !== "OWNER" && <button type="button" aria-label={`Remove ${m.user.name}`} onClick={() => confirm("Remove this member?") && run(() => api.delete(`/projects/${projectId}/members/${m.user._id}`), "Unable to remove member")} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"><X size={15} /></button>}
                </div>
              </li>))}</ul>
            {canManage(viewerRole) && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <input value={mq} onChange={(e) => setMq(e.target.value)} placeholder="Search people by name or email…" className="flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus:border-slate-400" />
                {roleSel(mRole, setMRole)}
                {mResults.length > 0 && <div className="w-full rounded-lg border bg-white shadow-sm">{mResults.map((u) => (<button key={u._id} type="button" onClick={() => { run(() => api.post(`/projects/${projectId}/members`, { userId: u._id, role: mRole }), "Unable to add member"); setMq(""); }} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50"><span>{u.name} <span className="text-slate-400">· {u.email}</span></span><Plus size={14} /></button>))}</div>}
              </div>)}
          </div>)}
      </section>
      {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="mt-6 flex flex-col gap-3 rounded-xl border bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <label className="flex flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2"><Search size={16} className="text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks…" className="w-full bg-transparent text-sm outline-none" /></label>
        <select value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">All priorities</option><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select>
      </div>
      {canWrite(viewerRole) ? (
        <form onSubmit={createTask} className="mt-4 flex flex-wrap gap-2 rounded-xl border bg-white p-3 shadow-sm">
          <input value={newTask.title} onChange={(e) => setNewTask((f) => ({ ...f, title: e.target.value }))} required maxLength={200} placeholder="New task title" className="min-w-[180px] flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus:border-slate-400" />
          <select value={newTask.priority} onChange={(e) => setNewTask((f) => ({ ...f, priority: e.target.value }))} className="rounded-lg border px-2 py-2 text-sm"><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select>
          <select value={newTask.assignee} onChange={(e) => setNewTask((f) => ({ ...f, assignee: e.target.value }))} className="rounded-lg border px-2 py-2 text-sm"><option value="">Unassigned</option>{project.members.map((m) => <option key={m.user._id} value={m.user._id}>{m.user.name}</option>)}</select>
          <input type="date" value={newTask.dueDate} onChange={(e) => setNewTask((f) => ({ ...f, dueDate: e.target.value }))} className="rounded-lg border px-2 py-2 text-sm" />
          <button disabled={creating} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-60">{creating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}Add task</button>
        </form>) : <p className="mt-4 text-sm text-slate-500">You have read-only access to this project.</p>}
      {taskError && <p className="mt-2 text-sm text-red-700">{taskError}</p>}
      <section className="mt-6 grid gap-4 xl:grid-cols-5">
        {columns.map((col) => (
          <div key={col.key} className="min-h-72 rounded-xl bg-slate-100 p-3" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const task = tasks.find((x) => x._id === dragId); if (["TODO", "IN_PROGRESS"].includes(col.key) && task && task.status !== col.key) run(() => api.patch(`/projects/${projectId}/tasks/${task._id}`, { status: col.key }), "Unable to move task"); setDragId(null); }}>
            <h2 className="mb-3 flex items-center justify-between text-sm font-semibold text-slate-700">{col.label}<span className="rounded-full bg-white px-2 py-0.5 text-xs text-slate-500">{byCol[col.key].length}</span></h2>
            {byCol[col.key].map((t) => (
              <article key={t._id} draggable={canWrite(viewerRole) && ["TODO", "IN_PROGRESS"].includes(t.status)} onDragStart={() => setDragId(t._id)} className="mb-3 rounded-lg border bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between gap-2"><button type="button" onClick={() => toggle(t._id)} className="text-left text-sm font-medium text-slate-900 hover:underline">{t.title}</button>
                  {canManage(viewerRole) && <button type="button" aria-label="Delete task" onClick={() => confirm("Delete this task?") && run(() => api.delete(`/projects/${projectId}/tasks/${t._id}`), "Unable to delete task")} className="shrink-0 rounded p-1 text-slate-300 hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></button>}</div>
                {t.description && <p className="mt-1 text-xs text-slate-500">{t.description}</p>}
                <div className="mt-3 flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${pStyle[t.priority]}`}>{t.priority}</span>{t.assignee && <span className="text-[11px] text-slate-500">{t.assignee.name}</span>}{t.dueDate && <span className="text-[11px] text-slate-400">Due {new Date(t.dueDate).toLocaleDateString()}</span>}</div>
                {canWrite(viewerRole) && ["TODO", "IN_PROGRESS"].includes(t.status) && <select value={t.status} onChange={(e) => run(() => api.patch(`/projects/${projectId}/tasks/${t._id}`, { status: e.target.value }), "Unable to update task")} className="mt-3 w-full rounded border p-1 text-xs">{columns.filter((c) => ["TODO", "IN_PROGRESS"].includes(c.key)).map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select>}
                {user?.role === "EMPLOYEE" && t.assignee?._id === user._id && ["TODO", "IN_PROGRESS"].includes(t.status) && <button type="button" onClick={() => submitTask(t._id)} className="mt-2 w-full rounded-lg bg-indigo-700 px-2 py-1.5 text-xs font-medium text-white">Submit for approval</button>}
                <button type="button" onClick={() => toggle(t._id)} className="mt-2 flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"><MessageSquare size={12} />{comments[t._id]?.length ? `${comments[t._id].length} comments` : "Comments"}</button>
                {expanded === t._id && (
                  <div className="mt-3 space-y-2 border-t pt-3">
                    {(comments[t._id] || []).map((c) => { const mine = c.author._id === user?._id; return (
                      <div key={c._id} className="rounded-lg bg-slate-50 p-2 text-xs">
                        <div className="flex items-center justify-between"><span className="font-medium text-slate-700">{c.author.name}</span>
                          <span className="flex gap-1">{mine && <button type="button" aria-label="Edit comment" onClick={() => setEditing({ id: c._id, body: c.body })} className="text-slate-300 hover:text-slate-700"><Pencil size={12} /></button>}
                            {(mine || canManage(viewerRole)) && <button type="button" aria-label="Delete comment" onClick={() => delComment(t._id, c._id)} className="text-slate-300 hover:text-red-600"><X size={12} /></button>}</span></div>
                        {editing?.id === c._id ? (<div className="mt-1 flex gap-1"><input value={editing.body} onChange={(e) => setEditing({ id: c._id, body: e.target.value })} maxLength={5000} className="flex-1 rounded border px-2 py-1 text-xs" /><button type="button" aria-label="Save" onClick={() => saveComment(t._id)}><Check size={14} /></button></div>) : <p className="mt-1 whitespace-pre-wrap text-slate-600">{c.body}</p>}
                      </div>); })}
                    {canWrite(viewerRole) && <form onSubmit={(e) => { e.preventDefault(); postComment(t._id); }} className="flex gap-1"><input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={5000} placeholder="Add a comment…" className="flex-1 rounded border px-2 py-1 text-xs outline-none focus:border-slate-400" /><button className="rounded bg-slate-900 px-2 py-1 text-xs text-white">Post</button></form>}
                    <div className="border-t pt-2"><p className="mb-2 flex items-center gap-1 text-[11px] font-semibold text-slate-600"><Paperclip size={12} />Attachments</p>{(attachments[t._id] || []).map((file) => <div key={file._id} className="flex items-center justify-between gap-2 py-1 text-xs"><span className="truncate">{file.name}</span><span className="flex shrink-0 gap-2"><button type="button" title="View image" onClick={() => viewAttachment(file)} className="text-slate-500 hover:text-slate-900"><Eye size={14} /></button><button type="button" title="Download" onClick={() => downloadAttachment(file)} className="text-slate-500 hover:text-slate-900"><Download size={14} /></button>{(file.uploader === user?._id || canManage(viewerRole) || user?.role === "ADMIN" || user?.role === "MANAGER") && <button type="button" title="Delete attachment" onClick={() => deleteAttachment(t._id, file)} className="text-rose-500"><Trash2 size={14} /></button>}</span></div>)}{canWrite(viewerRole) && <label className="mt-2 inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-indigo-700"><Plus size={13} />Upload attachment<input type="file" accept="image/png,image/jpeg,application/pdf,text/plain" className="sr-only" onChange={(e) => { uploadAttachment(t._id, e.target.files?.[0]); e.target.value = ""; }} /></label>}</div>
                  </div>)}
              </article>))}
            {!byCol[col.key].length && <p className="py-6 text-center text-xs text-slate-400">No tasks</p>}
          </div>))}
      </section>
      {preview && <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/70 p-4" role="dialog" aria-modal="true"><div className="max-h-[90vh] max-w-4xl overflow-auto rounded-xl bg-white p-3"><button type="button" onClick={closePreview} className="mb-2 rounded border px-3 py-1 text-sm">Close preview</button><img src={preview} alt="Attachment preview" className="max-h-[75vh] max-w-full object-contain" /></div></div>}
    </main>
  );
}
