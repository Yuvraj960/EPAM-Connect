import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, type JoiningDetails, type UserProfile } from '../lib/api';

interface AuthContextValue {
  user: UserProfile | null;
  joining: JoiningDetails | null;
  loading: boolean;
  refreshAuth: () => Promise<void>;
  setAuthState: (user: UserProfile | null, joining: JoiningDetails | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [joining, setJoining] = useState<JoiningDetails | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshAuth = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: UserProfile | null; joining: JoiningDetails | null }>(
        '/api/auth/me'
      );
      setUser(data.user ?? null);
      setJoining(data.joining ?? null);
    } catch {
      setUser(null);
      setJoining(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const setAuthState = useCallback(
    (nextUser: UserProfile | null, nextJoining: JoiningDetails | null) => {
      setUser(nextUser);
      setJoining(nextJoining);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setJoining(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, joining, loading, refreshAuth, setAuthState, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
