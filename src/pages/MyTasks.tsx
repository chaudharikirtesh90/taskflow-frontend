import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import api from "../lib/api";

export default function MyTasks() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      api.get("/dashboard")
        .then((r) => { const q = search.trim().toLowerCase(); setTasks((r.data.myTasks || []).filter((t: any) => (!q || t.title.toLowerCase().includes(q)) && (!status || t.status === status))); setError(""); })
        .catch((e) => setError(e.response?.data?.message || "Unable to load tasks"))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [search, status]);

  const now = Date.now();
  return (
    <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
      <h1 className="text-3xl font-semibold">My tasks</h1>
      <div className="mt-6 flex flex-col gap-3 rounded-xl border bg-white p-3 shadow-sm sm:flex-row sm:items-center">
        <label className="flex flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2"><Search size={16} className="text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search my tasks…" className="w-full bg-transparent text-sm outline-none" /></label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">All statuses</option><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="SUBMITTED">Submitted</option><option value="DONE">Done</option></select>
      </div>
      {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
      {loading ? <p className="mt-6 text-sm text-slate-500">Loading tasks…</p> : (
        <section className="mt-6 divide-y rounded-xl border bg-white">
          {tasks.map((t) => {
            const overdue = t.dueDate && t.status !== "DONE" && new Date(t.dueDate).getTime() < now;
            return (
              <article key={t._id} className="flex items-center justify-between gap-4 p-4">
                <div><p className="font-medium">{t.title}</p><p className="mt-1 text-xs text-slate-500">{t.project?.name} • {t.status.replaceAll("_", " ")} • {t.priority}{t.dueDate && <span className={overdue ? "font-semibold text-rose-600" : ""}> • Due {new Date(t.dueDate).toLocaleDateString()}{overdue ? " (overdue)" : ""}</span>}</p></div>
                {t.project?._id && <Link to={`/projects/${t.project._id}`} className="text-xs font-semibold hover:text-indigo-600">Open</Link>}
              </article>
            );
          })}
          {!tasks.length && <p className="p-4 text-sm text-slate-500">No tasks found.</p>}
        </section>
      )}
    </main>
  );
}
