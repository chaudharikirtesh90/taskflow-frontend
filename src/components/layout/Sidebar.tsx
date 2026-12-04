import { Activity, Bell, CheckSquare, ClipboardCheck, FolderKanban, LayoutDashboard, Settings, ShieldCheck, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const baseNavigation = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Projects', path: '/projects', icon: FolderKanban },
  { name: 'My tasks', path: '/tasks', icon: CheckSquare },
  { name: 'Notifications', path: '/notifications', icon: Bell },
  { name: 'My activity', path: '/activity', icon: Activity },
  { name: 'Profile and security', path: '/settings', icon: Settings },
];
export default function Sidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { user } = useAuth();
  const manager = user && ['ADMIN', 'MANAGER'].includes(user.role);
  const items = [...baseNavigation.slice(0, 3), ...(manager ? [{ name: 'Approvals', path: '/approvals', icon: ClipboardCheck }] : []), ...baseNavigation.slice(3), ...(manager ? [{ name: 'User management', path: '/admin', icon: ShieldCheck }] : [])];
  return <>{isOpen && <button aria-label="Close navigation" onClick={onClose} className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden" />}<aside className={['fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200/80 bg-white px-3 transition-transform duration-200 lg:translate-x-0', isOpen ? 'translate-x-0' : '-translate-x-full'].join(' ')}>
    <div className="flex h-16 items-center justify-between px-3"><div className="flex items-center gap-2.5"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white shadow-sm">T</div><span className="text-lg font-semibold tracking-tight text-slate-900">TaskFlow</span></div><button aria-label="Close navigation" onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"><X size={18} /></button></div>
    <div className="mx-2 mb-4 rounded-xl border bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-800">{user?.role || 'Workspace'} workspace</p><p className="mt-1 text-[11px] text-slate-500">{user?.role || 'Member'}</p></div>
    <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Workspace</p><nav className="space-y-1 px-1">{items.map((item) => { const Icon = item.icon; return <NavLink key={item.name} to={item.path} onClick={onClose} className={({ isActive }) => ['flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'].join(' ')}><Icon size={18} />{item.name}</NavLink>; })}</nav>
    <div className="mt-auto border-t p-3"><NavLink to="/settings" onClick={onClose} className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-slate-50"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-sm font-semibold text-slate-700">{user?.name?.charAt(0).toUpperCase()}</div><div className="min-w-0"><p className="truncate text-sm font-medium text-slate-900">{user?.name}</p><p className="truncate text-xs text-slate-500">{user?.email}</p></div></NavLink></div>
  </aside></>;
}
