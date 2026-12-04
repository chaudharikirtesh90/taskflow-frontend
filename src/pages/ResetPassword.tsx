import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../lib/api';
import { AuthShell, Password } from './Login';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError('');
    if (new TextEncoder().encode(password).length > 72) { setError('Password must be 72 UTF-8 bytes or fewer.'); return; }
    try { await api.post('/auth/reset-password', { token, password }); setDone(true); }
    catch (e: any) { setError(e.response?.data?.message || e.response?.data?.errors?.[0]?.message || 'Unable to reset password.'); }
  };
  return <AuthShell><h1 className="text-2xl font-semibold">Choose a new password</h1>
    {!token ? <p role="alert" className="mt-4 text-sm text-red-700">This reset link is missing its token.</p> : done ? <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Password reset. You can now sign in.</p> : <form onSubmit={submit} className="mt-6 space-y-4"><Password label="New password" value={password} onChange={setPassword} show={show} toggle={() => setShow(!show)} autoComplete="new-password" />{error && <p role="alert" className="text-sm text-red-700">{error}</p>}<button className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white">Reset password</button></form>}
    <p className="mt-6 text-center text-sm"><Link to="/login" className="font-medium hover:underline">Go to sign in</Link></p>
  </AuthShell>;
}
