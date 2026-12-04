import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2, FolderKanban, ListTodo } from "lucide-react";
import api from "../lib/api";

export default function Dashboard() {
  const [data, setData] = useState<any>();
  const [error, setError] = useState("");
  useEffect(() => { api.get("/dashboard").then((r) => setData(r.data)).catch((e) => setError(e.response?.data?.message || "Unable to load dashboard")); }, []);
  if (error) return <main className="p-8 text-red-700">{error}</main>;
  if (!data) return <main className="p-8 text-slate-500">Loading dashboard...</main>;
  const s = data.stats;
  const cards = [
    { label: "Total projects", value: s.totalProjects, icon: FolderKanban }, { label: "Active projects", value: s.activeProjects, icon: FolderKanban },
    { label: "Total tasks", value: s.totalTasks, icon: ListTodo }, { label: "Completed", value: s.byStatus.DONE, icon: CheckCircle2 },
    { label: "In progress", value: s.byStatus.IN_PROGRESS, icon: ListTodo }, { label: "Submitted", value: s.byStatus.SUBMITTED, icon: ListTodo },
    { label: "In review", value: s.byStatus.IN_REVIEW, icon: ListTodo },
    { label: "Overdue", value: s.overdueTasks, icon: AlertTriangle, warn: s.overdueTasks > 0 }, { label: "Completion rate", value: `${s.completionRate}%`, icon: CheckCircle2 },
  ];
  return (
    <main className="mx-auto max-w-[1600px] p-4 sm:p-6 lg:p-8">
      <h1 className="text-3xl font-semibold">Dashboard</h1>
      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, warn }: any) => (
          <article key={label} className="rounded-xl border bg-white p-5">
            <span className={`inline-flex rounded-lg p-2 ${warn ? "bg-rose-50 text-rose-600" : "bg-slate-100 text-slate-700"}`}><Icon size={18} /></span>
            <p className="mt-4 text-sm text-slate-500">{label}</p><p className={`mt-1 text-3xl font-semibold ${warn ? "text-rose-600" : ""}`}>{value}</p>
          </article>
        ))}
      </section>
      <section className="mt-7 grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-5">
          <h2 className="font-semibold">My open tasks</h2>
          {!data.tasks.length && <p className="mt-3 text-sm text-slate-500">Nothing assigned to you right now.</p>}
          {data.tasks.map((t: any) => (<div key={t._id} className="mt-3 border-t pt-3"><p className="text-sm font-medium">{t.title}</p><p className="text-xs text-slate-500">{t.project?.name} • {t.priority}</p></div>))}
          <Link to="/tasks" className="mt-4 inline-block text-sm font-medium hover:underline">See all tasks</Link>
        </div>
        <div className="rounded-xl border bg-white p-5">
          <h2 className="font-semibold">Recent activity</h2>
          {!data.recentActivity.length && <p className="mt-3 text-sm text-slate-500">No recent activity.</p>}
          {data.recentActivity.map((a: any) => (<div key={a.id} className="mt-3 flex items-center justify-between border-t pt-3 text-sm"><div><p className="font-medium text-slate-800">{a.title}</p><p className="text-xs text-slate-500">{a.project} • {a.status.replaceAll("_", " ")}</p></div><span className="text-xs text-slate-400">{new Date(a.updatedAt).toLocaleDateString()}</span></div>))}
        </div>
      </section>
    </main>
  );
}
