import { createContext, useContext, useState, useCallback } from 'react';
import {
  login as apiLogin,
  logout as apiLogout,
} from '../api/endpoints';
import { getTokens, setTokens, clearAuth, getStoredUser, setStoredUser, getApiBase, setApiBase } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredUser());
  const [apiBase, setApiBaseState] = useState(getApiBase());

  const login = useCallback(async (email, password) => {
    const data = await apiLogin(email, password);
    setTokens(data.access, data.refresh);
    setStoredUser(data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    const { refresh } = getTokens();
    try {
      if (refresh) await apiLogout(refresh);
    } catch {
      // Best-effort server-side logout; local state is cleared regardless.
    }
    clearAuth();
    setUser(null);
  }, []);

  const updateApiBase = useCallback((url) => {
    setApiBase(url);
    setApiBaseState(getApiBase());
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, apiBase, setApiBase: updateApiBase }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
