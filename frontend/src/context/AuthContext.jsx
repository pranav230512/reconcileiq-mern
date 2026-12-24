import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api.js';
const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    try { const { data } = await api.get('/auth/me'); setUser(data.user); }
    catch { setUser(null); } finally { setLoading(false); }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const h = () => setUser(null);
    window.addEventListener('riq:unauthorized', h);
    return () => window.removeEventListener('riq:unauthorized', h);
  }, []);
  const login = async (email, password) => { const { data } = await api.post('/auth/login', { email, password }); setUser(data.user); };
  const register = async (name, email, password) => { const { data } = await api.post('/auth/register', { name, email, password }); setUser(data.user); };
  const logout = async () => { await api.post('/auth/logout'); setUser(null); };
  return <Ctx.Provider value={{ user, loading, login, register, logout, refresh }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
