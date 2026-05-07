import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../utils/api';
import useSWR from 'swr';

const AuthContext = createContext();

/**
 * AuthProvider — Administra la sesión del panel de administración.
 * 
 * Con la arquitectura unificada, el admin usa el MISMO token que el usuario público
 * (`cypher_user_token`). El backend verifica que el `rol` del JWT sea admin/superadmin/editor.
 * Ya no existe un `cypher_admin_token` separado.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('cypher_user_token'));

  // Escuchar cambios de token provenientes del login público
  useEffect(() => {
    const syncToken = () => {
      const t = localStorage.getItem('cypher_user_token');
      if (t !== token) setToken(t || null);
    };
    window.addEventListener('storage', syncToken);
    // Polling rápido para detectar cambios within same tab
    const interval = setInterval(syncToken, 1000);
    return () => {
      window.removeEventListener('storage', syncToken);
      clearInterval(interval);
    };
  }, [token]);

  // SWR valida la sesión admin consultando /auth/admin/me
  const { data, error, mutate, isLoading } = useSWR(
    token ? '/auth/admin/me' : null,
    (url) => api.get(url).then(res => res.user),
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    }
  );

  const login = async (email, password) => {
    // Login unificado — la respuesta incluye el token de usuario con el rol elevado
    const res = await api.post('/auth/login', { email, password });
    if (res.token) {
      localStorage.setItem('cypher_user_token', res.token);
      // Limpiar el legacy admin token si existiera
      localStorage.removeItem('cypher_admin_token');
      setToken(res.token);
      window.dispatchEvent(new StorageEvent('storage', { key: 'cypher_user_token', newValue: res.token }));
      await mutate(res.user);
    }
    return res;
  };

  const logout = () => {
    localStorage.removeItem('cypher_user_token');
    localStorage.removeItem('cypher_admin_token');
    setToken(null);
    window.dispatchEvent(new StorageEvent('storage', { key: 'cypher_user_token', newValue: null }));
    mutate(null, false);
  };

  const val = {
    user: data,
    isLoading,
    error,
    login,
    logout,
    isAuthenticated: !!data,
  };

  return <AuthContext.Provider value={val}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}