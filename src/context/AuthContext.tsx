import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import api, { refreshSession } from '../lib/api';
import { getAccessToken, setAccessToken } from '../lib/sessionToken';
import { connectSocket, disconnectSocket } from '../lib/socket';

export type User = { _id: string; name: string; email: string; role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE'; organization: string; avatar?: string; isActive?: boolean };
type Credentials = { email: string; password: string };
type RegisterData = Credentials & { name: string; organizationCode: string };
type AuthValue = { user: User | null; token: string | null; loading: boolean; login: (data: Credentials) => Promise<void>; register: (data: RegisterData) => Promise<void>; logout: () => Promise<void>; setUser: (user: User) => void };
const AuthContext = createContext<AuthValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getAccessToken());
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const clear = () => { setAccessToken(null); setToken(null); setUserState(null); disconnectSocket(); };
  const save = (data: { accessToken: string; user: User }) => {
    setAccessToken(data.accessToken); setToken(data.accessToken); setUserState(data.user); connectSocket(data.accessToken);
  };

  useEffect(() => {
    let active = true;
    const unauthorized = () => clear();
    const refreshed = (event: Event) => {
      const detail = (event as CustomEvent<{ accessToken: string; user: User }>).detail;
      if (detail?.accessToken && detail?.user) save(detail);
    };
    window.addEventListener('taskflow:unauthorized', unauthorized);
    window.addEventListener('taskflow:token', refreshed);
    refreshSession().catch(clear).finally(() => { if (active) setLoading(false); });
    return () => { active = false; window.removeEventListener('taskflow:unauthorized', unauthorized); window.removeEventListener('taskflow:token', refreshed); };
  }, []);

  const setUser = (next: User) => setUserState(next);
  const value = useMemo<AuthValue>(() => ({
    user, token, loading, setUser,
    login: async (data) => save((await api.post('/auth/login', data)).data),
    register: async (data) => save((await api.post('/auth/register', data)).data),
    logout: async () => { try { await api.post('/auth/logout'); } finally { clear(); } },
  }), [user, token, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => { const value = useContext(AuthContext); if (!value) throw new Error('useAuth must be used within AuthProvider'); return value; };
