import { FolderKanban, Loader2, Plus, Search, Users, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../lib/api";

type Project = { _id: string; name: string; description: string; progress: number; members: { user: { _id: string; name: string }; role: string }[]; dueDate: string | null; status: "PLANNING" | "IN_PROGRESS" | "COMPLETED"; priority: string };
const filters = [{ label: "All", value: "" }, { label: "Planning", value: "PLANNING" }, { label: "In progress", value: "IN_PROGRESS" }, { label: "Completed", value: "COMPLETED" }];
const label = (s: Project["status"]) => ({ IN_PROGRESS: "In progress", COMPLETED: "Completed", PLANNING: "Planning" }[s] ?? s);
const style = (s: Project["status"]) => ({ COMPLETED: "bg-emerald-50 text-emerald-700", IN_PROGRESS: "bg-sky-50 text-sky-700", PLANNING: "bg-amber-50 text-amber-700" }[s] ?? "bg-slate-50 text-slate-700");
const tones = ["bg-indigo-600", "bg-sky-600", "bg-emerald-600", "bg-amber-600", "bg-violet-600"];
const due = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "No due date");
const field = "mt-2 w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100";

export default function Projects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? ""); const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false); const [creating, setCreating] = useState(false); const [formError, setFormError] = useState("");
  const [form, setForm] = useState({ name: "", description: "", priority: "MEDIUM", dueDate: "" });

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoading(true); setError("");
        const r = await api.get("/projects", { params: { search: query.trim() || undefined, status: status || undefined }, signal: controller.signal });
        setProjects(r.data.projects || []);
      } catch (e: any) { if (e.code !== "ERR_CANCELED") setError(e.response?.data?.message || "Failed to fetch projects"); }
      finally { if (!controller.signal.aborted) setLoading(false); }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, status]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault(); if (!form.name.trim()) return;
    setCreating(true); setFormError("");
    try {
      const r = await api.post("/projects", { name: form.name.trim(), description: form.description.trim() || undefined, priority: form.priority, dueDate: form.dueDate || undefined });
      setProjects((p) => [r.data.project, ...p]); setForm({ name: "", description: "", priority: "MEDIUM", dueDate: "" }); setShowForm(false);
    } catch (e: any) { setFormError(e.response?.data?.errors?.[0]?.message || e.response?.data?.message || "Unable to create project"); }
    finally { setCreating(false); }
  };

  return (
    <div className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">Projects</h1><p className="mt-2 text-sm text-slate-500">Plan, track, and deliver your team's best work.</p></div>
        <button type="button" onClick={() => setShowForm((v) => !v)} className="inline-flex w-fit items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800">{showForm ? <X size={17} /> : <Plus size={17} />}{showForm ? "Cancel" : "New project"}</button>
      </div>
      {showForm && (
        <form onSubmit={create} className="mt-6 rounded-xl border bg-white p-5 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Project name<input required autoFocus maxLength={120} value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className={field} /></label>
            <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Description<textarea maxLength={4000} rows={2} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={field} /></label>
            <label className="block text-sm font-medium text-slate-700">Priority<select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))} className={field}><option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option></select></label>
            <label className="block text-sm font-medium text-slate-700">Due date<input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className={field} /></label>
          </div>
          {formError && <p className="mt-3 text-sm text-red-700">{formError}</p>}
          <div className="mt-4 flex justify-end"><button disabled={creating} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60">{creating && <Loader2 size={16} className="animate-spin" />}{creating ? "Creating…" : "Create project"}</button></div>
        </form>
      )}
      {error && <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      <div className="mt-7 flex flex-col gap-3 rounded-xl border bg-white p-3 shadow-sm md:flex-row md:items-center">
        <label className="flex flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5"><Search size={17} className="text-slate-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search projects" placeholder="Search projects..." className="w-full bg-transparent text-sm outline-none" /></label>
        <div className="flex gap-1 overflow-auto">{filters.map((f) => (<button key={f.label} type="button" onClick={() => setStatus(f.value)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${status === f.value ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{f.label}</button>))}</div>
      </div>
      {loading && <div className="mt-10 flex justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" /></div>}
      {!loading && (
        <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((p, i) => (
            <article key={p._id} className="rounded-xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
              <div className="flex items-center gap-3">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tones[i % tones.length]} text-sm font-semibold text-white`}>{p.name.charAt(0).toUpperCase()}</span>
                <div><h2 className="text-sm font-semibold text-slate-900">{p.name}</h2><span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${style(p.status)}`}>{label(p.status)}</span></div>
              </div>
              <p className="mt-5 min-h-10 text-sm leading-5 text-slate-500">{p.description || "No description provided."}</p>
              <div className="mt-6"><div className="flex justify-between text-xs"><span className="font-medium text-slate-600">Progress</span><span className="font-semibold text-slate-800">{p.progress}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-900 transition-all" style={{ width: `${p.progress}%` }} /></div></div>
              <div className="mt-5 flex items-center justify-between border-t pt-4">
                <div className="flex -space-x-2">{p.members.slice(0, 4).map((m) => (<span key={m.user._id} title={m.user.name} className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-[10px] font-semibold text-slate-700">{m.user.name?.charAt(0).toUpperCase()}</span>))}{p.members.length > 4 && <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[10px] text-slate-600">+{p.members.length - 4}</span>}</div>
                <p className="text-xs text-slate-500">Due {due(p.dueDate)}</p>
              </div>
              <div className="mt-3 flex items-center justify-between"><span className="flex items-center gap-1 text-xs text-slate-500"><Users size={13} />{p.members.length} {p.members.length === 1 ? "member" : "members"}</span><Link to={`/projects/${p._id}`} className="text-xs font-semibold text-slate-800 hover:text-indigo-600">Open project</Link></div>
            </article>
          ))}
        </div>
      )}
      {!loading && !projects.length && (
        <div className="mt-6 rounded-xl border border-dashed bg-white py-16 text-center"><FolderKanban className="mx-auto text-slate-300" /><p className="mt-3 font-medium text-slate-700">{query || status ? "No projects found" : "No projects yet"}</p><p className="mt-1 text-sm text-slate-500">{query || status ? "Try a different search or filter." : "Create your first project to get started."}</p></div>
      )}
    </div>
  );
}
