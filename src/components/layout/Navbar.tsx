import { Bell, ChevronDown, LogOut, Menu, Search } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import api from "../../lib/api";
import { useAuth } from "../../context/AuthContext";

const pageTitles: Record<string, string> = { "/dashboard": "Overview", "/projects": "Projects", "/tasks": "My Tasks", "/notifications": "Notifications", "/analytics": "Analytics", "/settings": "Settings", "/admin": "Admin" };

export default function Navbar({ onMenuClick }: { onMenuClick: () => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [unread, setUnread] = useState(0);
  const [q, setQ] = useState("");
  useEffect(() => {
    const refresh = () => api.get("/notifications").then((r) => setUnread(r.data.unread ?? 0)).catch(() => {});
    refresh();
    window.addEventListener("taskflow:notification", refresh); window.addEventListener("taskflow:notifications-changed", refresh);
    return () => { window.removeEventListener("taskflow:notification", refresh); window.removeEventListener("taskflow:notifications-changed", refresh); };
  }, []);
  const title = pageTitles[location.pathname] ?? "Project workspace";
  return <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur lg:left-72 lg:px-8">
    <div className="flex min-w-0 items-center gap-3 lg:gap-7"><button aria-label="Open navigation" onClick={onMenuClick} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu size={20} /></button><h2 className="hidden truncate text-sm font-semibold text-slate-900 sm:block">{title}</h2><form onSubmit={(e) => { e.preventDefault(); navigate(`/projects?q=${encodeURIComponent(q.trim())}`); }}><label className="flex w-40 items-center gap-2 rounded-lg border bg-slate-50 px-3 py-2 transition focus-within:border-slate-400 focus-within:bg-white sm:w-64"><Search size={16} className="shrink-0 text-slate-400" /><input aria-label="Search" type="search" placeholder="Search projects..." value={q} onChange={(e) => setQ(e.target.value)} className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" /></label></form></div>
    <div className="flex items-center gap-2 sm:gap-4"><button aria-label="View notifications" onClick={() => navigate('/notifications')} className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"><Bell size={20} />{unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">{unread > 9 ? "9+" : unread}</span>}</button><div className="flex items-center gap-2 rounded-lg p-1 sm:pr-2"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 text-xs font-semibold text-white">{user?.name?.charAt(0).toUpperCase()}</span><span className="hidden sm:block"><span className="block text-xs font-semibold text-slate-800">{user?.name}</span><span className="block text-[11px] text-slate-500">{user?.role === 'ADMIN' ? 'Administrator' : 'Workspace member'}</span></span><ChevronDown size={14} className="hidden text-slate-400 sm:block" /><button aria-label="Log out" onClick={async()=>{await logout();navigate('/login',{replace:true});}} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"><LogOut size={16}/></button></div></div>
  </header>;
}
