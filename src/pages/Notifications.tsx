import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api";

export default function Notifications() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = () => api.get("/notifications").then((r) => { setItems(r.data.notifications); setError(""); }).catch((e) => setError(e.response?.data?.message || "Unable to load notifications")).finally(() => setLoading(false));
  useEffect(() => { load(); const on = () => load(); window.addEventListener("taskflow:notification", on); return () => window.removeEventListener("taskflow:notification", on); }, []);
  const changed = async () => { await load(); window.dispatchEvent(new Event("taskflow:notifications-changed")); };
  const unread = items.filter((n) => !n.readAt).length;
  return (
    <main className="mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
      <div className="flex justify-between"><div><h1 className="text-3xl font-semibold">Notifications</h1><p className="mt-2 text-sm text-slate-500">{unread} unread</p></div>
        <button onClick={async () => { await api.patch("/notifications/read", {}); changed(); }} disabled={!unread} className="text-sm font-medium disabled:opacity-40">Mark all read</button></div>
      {error && <p className="mt-4 text-sm text-red-700">{error}</p>}
      <section className="mt-7 divide-y rounded-xl border bg-white">
        {loading && <p className="p-5 text-sm text-slate-500">Loading…</p>}
        {items.map((n) => (
          <article key={n._id} className={`p-5 ${!n.readAt ? "bg-indigo-50/40" : ""}`}>
            <p className="text-sm font-medium">{n.title}</p><p className="mt-1 text-sm text-slate-500">{n.message}</p>
            <div className="mt-2 flex gap-4 text-xs font-medium">
              {n.resource?.startsWith("/projects/") && <Link to={n.resource} className="hover:text-indigo-600">Open</Link>}
              {!n.readAt && <button onClick={async () => { await api.patch("/notifications/read", { notificationId: n._id }); changed(); }}>Mark read</button>}
            </div>
          </article>
        ))}
        {!loading && !items.length && <p className="p-5 text-sm text-slate-500">No notifications.</p>}
      </section>
    </main>
  );
}
