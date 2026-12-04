import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AuthShell, Password } from './Login';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [organizationCode, setOrganizationCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const strong = useMemo(() => password.length >= 10 && new TextEncoder().encode(password).length <= 72 && /[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password), [password]);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return setError('Please enter your full name.');
    if (!strong) return setError('Use 10–72 UTF-8 bytes with uppercase, lowercase, and a number.');
    if (password !== confirm) return setError('Passwords do not match.');
    setError(''); setBusy(true);
    try { await register({ name: name.trim(), email, password, organizationCode: organizationCode.trim() }); nav('/dashboard', { replace: true }); }
    catch (err: any) { setError(err.response?.data?.message || err.response?.data?.errors?.[0]?.message || 'Unable to create your account.'); }
    finally { setBusy(false); }
  };
  const input = 'mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-100';
  return <AuthShell>
    <h1 className="text-2xl font-semibold tracking-tight">Create your TaskFlow account</h1>
    <p className="mt-2 text-sm text-slate-500">Join your organization and start managing tasks.</p>
    <form onSubmit={submit} className="mt-7 space-y-4">
      <label className="block text-sm font-medium text-slate-700">Full name<input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={input} /></label>
      <label className="block text-sm font-medium text-slate-700">Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={input} /></label>
      <label className="block text-sm font-medium text-slate-700">Organization invite code<input required minLength={6} maxLength={80} value={organizationCode} onChange={(e) => setOrganizationCode(e.target.value)} autoComplete="off" className={input} /></label>
      <Password label="Password" value={password} onChange={setPassword} show={show} toggle={() => setShow(!show)} autoComplete="new-password" />
      <p className={strong ? 'text-xs text-emerald-700' : 'text-xs text-slate-500'}>10–72 UTF-8 bytes, including uppercase, lowercase, and a number</p>
      <Password label="Confirm password" value={confirm} onChange={setConfirm} show={show} toggle={() => setShow(!show)} autoComplete="new-password" />
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60">{busy && <LoaderCircle size={16} className="animate-spin" />}{busy ? 'Creating account…' : 'Create account'}</button>
    </form>
    <p className="mt-6 text-center text-sm text-slate-500">Already have an account? <Link className="font-semibold text-slate-900 hover:underline" to="/login">Sign in</Link></p>
  </AuthShell>;
}
