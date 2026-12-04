import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import { AuthShell } from './Login';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError('');
    try { await api.post('/auth/forgot-password', { email }); setSent(true); }
    catch (e: any) { setError(e.response?.data?.message || 'Unable to request a reset link.'); }
  };
  return <AuthShell><h1 className="text-2xl font-semibold">Reset your password</h1><p className="mt-2 text-sm text-slate-500">We’ll send a time limited reset link if this address belongs to an account.</p>
    {sent ? <p role="status" className="mt-6 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">If the account exists, a reset link is ready. In local development, check the backend terminal.</p> : <form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-medium">Email<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 w-full rounded-lg border px-3 py-2.5" /></label>{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<button className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white">Send reset link</button></form>}
    <p className="mt-6 text-center text-sm"><Link to="/login" className="font-medium hover:underline">Back to sign in</Link></p>
  </AuthShell>;
}
