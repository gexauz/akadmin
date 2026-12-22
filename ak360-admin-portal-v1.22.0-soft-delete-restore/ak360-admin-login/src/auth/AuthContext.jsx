import React from 'react';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, clearToken, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('ak360_session') || 'null'); } catch { return null; }
  });
  const [checking, setChecking] = useState(Boolean(getToken()));

  const refreshSession = useCallback(async () => {
    const data = await apiRequest('/backoffice/auth/session');
    setSession(data);
    sessionStorage.setItem('ak360_session', JSON.stringify(data));
    return data;
  }, []);

  useEffect(() => {
    const expireSession = () => { clearToken(); setSession(null); setChecking(false); };
    window.addEventListener('ak360:session-expired', expireSession);
    if (!getToken()) { setChecking(false); return () => window.removeEventListener('ak360:session-expired', expireSession); }
    refreshSession().catch(() => { clearToken(); setSession(null); }).finally(() => setChecking(false));
    return () => window.removeEventListener('ak360:session-expired', expireSession);
  }, [refreshSession]);

  const signIn = useCallback(async (credentials) => {
    const result = await apiRequest('/backoffice/auth/login', {
      method: 'POST', body: JSON.stringify(credentials)
    });
    const token = result?.mfa_token || result?.data?.mfa_token;
    const requiresMfa = Boolean(result?.mfa_required || result?.requires_mfa || result?.mfaRequired || (token && !result?.access_token && !result?.token && !result?.jwt && !result?.data?.access_token));
    if (requiresMfa) return { requiresMfa: true, mfaToken: token || null };

    const accessToken = result?.access_token || result?.accessToken || result?.token || result?.jwt || result?.data?.access_token || result?.data?.accessToken || result?.data?.token || result?.data?.jwt;
    if (!accessToken) {
      throw new Error('Login succeeded, but the API response did not contain a recognised JWT field. Check the login response format in the backend.');
    }
    setToken(accessToken);
    const current = await refreshSession();
    return { requiresMfa: false, session: current };
  }, [refreshSession]);

  const signOut = useCallback(async () => {
    try { if (getToken()) await apiRequest('/backoffice/auth/logout', { method: 'POST' }); }
    finally { clearToken(); setSession(null); }
  }, []);

  const value = useMemo(() => ({ session, checking, signIn, signOut, refreshSession }), [session, checking, signIn, signOut, refreshSession]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
