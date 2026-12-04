import { CheckCircle2, FolderKanban, ListTodo, TrendingUp } from "lucide-react";
import { useEffect, useState } from "react";
import api from "../lib/api";

const labels: Record<string, string> = { TODO: "To do", IN_PROGRESS: "In progress", IN_REVIEW: "In review", DONE: "Done" };
const colors: Record<string, string> = { TODO: "bg-slate-400", IN_PROGRESS: "bg-sky-500", IN_REVIEW: "bg-amber-500", DONE: "bg-emerald-500" };

export default function Analytics() {
  const [stats, setStats] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { Promise.all([api.get("/dashboard"), api.get("/projects")]).then(([d, p]) => { setStats(d.data.stats); setProjects(p.data.projects); }).catch((e) => setError(e.response?.data?.message || "Unable to load analytics")); }, []);
  if (error) return <div className="p-8 text-sm text-red-700">{error}</div>;
  if (!stats) return <div className="p-8 text-sm text-slate-500">Loading analytics...</div>;
  const metrics = [
    { name: "Completion rate", value: `${stats.completionRate}%`, icon: TrendingUp },
    { name: "Completed tasks", value: stats.byStatus.DONE, note: `of ${stats.totalTasks} total`, icon: CheckCircle2 },
    { name: "Open tasks", value: stats.totalTasks - stats.byStatus.DONE, note: `${stats.overdueTasks} overdue`, icon: ListTodo },
    { name: "Active projects", value: stats.activeProjects, note: `${stats.totalProjects} total`, icon: FolderKanban },
  ];
  const max = Math.max(1, ...Object.values<number>(stats.byStatus));
  return (
    <div className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Analytics</h1>
      <p className="mt-2 text-sm text-slate-500">Live numbers from your projects and tasks.</p>
      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ name, value, note, icon: Icon }: any) => (<article key={name} className="rounded-xl border bg-white p-5 shadow-sm"><span className="inline-flex rounded-lg bg-slate-100 p-2 text-slate-700"><Icon size={18} /></span><p className="mt-4 text-sm text-slate-500">{name}</p><p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>{note && <p className="mt-3 text-xs font-medium text-slate-500">{note}</p>}</article>))}
      </section>
      <section className="mt-7 grid gap-6 lg:grid-cols-3">
        <article className="rounded-xl border bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="font-semibold">Tasks by status</h2>
          <div className="mt-8 flex h-48 items-end justify-between gap-4">
            {Object.entries<number>(stats.byStatus).map(([k, n]) => (<div key={k} className="flex h-full flex-1 flex-col items-center justify-end gap-2"><span className="text-xs font-semibold text-slate-700">{n}</span><div className={`w-full rounded-t-md ${colors[k]}`} style={{ height: `${(n / max) * 80}%`, minHeight: 4 }} /><span className="text-[11px] text-slate-500">{labels[k]}</span></div>))}
          </div>
        </article>
        <article className="rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="font-semibold">Project health</h2>
          <div className="mt-6 space-y-5">
            {projects.slice(0, 6).map((p) => (<div key={p._id}><div className="flex justify-between text-sm"><span className="font-medium text-slate-700">{p.name}</span><span className="text-slate-500">{p.progress}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-900" style={{ width: `${p.progress}%` }} /></div></div>))}
            {!projects.length && <p className="text-sm text-slate-500">No projects yet.</p>}
          </div>
        </article>
      </section>
    </div>
  );
}
