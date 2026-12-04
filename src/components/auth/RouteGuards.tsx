import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
export function ProtectedRoute() { const { token, loading } = useAuth(); const location = useLocation(); if (loading) return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Checking your session…</div>; return token ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />; }
export function PublicOnlyRoute() { const { token, loading } = useAuth(); if (loading) return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading…</div>; return token ? <Navigate to="/dashboard" replace /> : <Outlet />; }

// UX-only guard: the API independently enforces ADMIN on every /api/admin route.
export function AdminRoute() { const { user } = useAuth(); return user && ['ADMIN', 'MANAGER'].includes(user.role) ? <Outlet /> : <Navigate to="/dashboard" replace />; }
