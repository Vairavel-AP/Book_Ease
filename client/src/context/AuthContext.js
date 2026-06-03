import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user,   setUser]   = useState(null);
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('be_token');
    if (token) {
      api.get('/auth/me')
        .then(r => { setUser(r.data.user); setTenant(r.data.tenant); })
        .catch(() => localStorage.removeItem('be_token'))
        .finally(() => setLoading(false));
    } else { setLoading(false); }
  }, []);

  const login = async (tenantSlug, email, password) => {
    const r = await api.post('/auth/login', { tenantSlug, email, password });
    localStorage.setItem('be_token', r.data.token);
    setUser(r.data.user); setTenant(r.data.tenant);
    return r.data;
  };

  const register = async (payload) => {
    const r = await api.post('/auth/register', payload);
    localStorage.setItem('be_token', r.data.token);
    setUser(r.data.user);
    return r.data;
  };

  const logout = () => {
    localStorage.removeItem('be_token');
    setUser(null); setTenant(null);
  };

  return (
    <AuthContext.Provider value={{ user, tenant, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
