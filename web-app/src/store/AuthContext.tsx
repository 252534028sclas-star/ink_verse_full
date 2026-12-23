import React, { createContext, useCallback, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import type { AuthUser } from '../types';

const STORAGE_KEY = 'inkverse_auth_user';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  setAuthUser: (user: AuthUser | null) => void;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const setAuthUser = useCallback((next: AuthUser | null) => {
    setUser(next);
    try {
      if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setAuthUser(null);
  }, [setAuthUser]);

  useEffect(() => {
    const onUnauthorized = () => setAuthUser(null);
    window.addEventListener('inkverse:unauthorized', onUnauthorized);
    return () => window.removeEventListener('inkverse:unauthorized', onUnauthorized);
  }, [setAuthUser]);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user?.user_id), setAuthUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
