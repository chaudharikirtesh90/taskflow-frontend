import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setError(''); setBusy(true);
    try { await login({ email, password }); nav(location.state?.from?.pathname || '/dashboard', { replace: true }); }
    catch (err: any) { setError(err.response?.data?.message || 'Unable to sign in. Please try again.'); }
    finally { setBusy(false); }
  };
  return <AuthShell>
    <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
    <p className="mt-2 text-sm text-slate-500">Sign in to continue to your workspace.</p>
    <form onSubmit={submit} className="mt-7 space-y-4">
      <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
      <Password label="Password" value={password} onChange={setPassword} show={show} toggle={() => setShow(!show)} autoComplete="current-password" />
      <div className="flex justify-end text-sm"><Link className="font-medium text-slate-700 hover:underline" to="/forgot-password">Forgot password?</Link></div>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60">{busy && <LoaderCircle size={16} className="animate-spin" />}{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
    <p className="mt-6 text-center text-sm text-slate-500">Don’t have an account? <Link className="font-semibold text-slate-900 hover:underline" to="/register">Create an account</Link></p>
  </AuthShell>;
}

export function AuthShell({ children }: { children: React.ReactNode }) {
  return <main className="grid min-h-screen place-items-center bg-slate-50 p-4"><section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><Link to="/login" className="mb-8 flex items-center gap-2.5"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 font-bold text-white">T</span><span className="text-xl font-semibold tracking-tight text-slate-900">TaskFlow</span></Link>{children}</section></main>;
}
function Field({ label, type, value, onChange, autoComplete }: { label: string; type: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  return <label className="block text-sm font-medium text-slate-700">{label}<input required type={type} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100" /></label>;
}
export function Password({ label, value, onChange, show, toggle, autoComplete }: { label: string; value: string; onChange: (v: string) => void; show: boolean; toggle: () => void; autoComplete: string }) {
  return <label className="block text-sm font-medium text-slate-700">{label}<span className="relative mt-2 block"><input required maxLength={72} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-11 text-sm outline-none transition focus:border-slate-500 focus:ring-2 focus:ring-slate-100" /><button type="button" onClick={toggle} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-500 hover:bg-slate-100">{show ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>;
}
