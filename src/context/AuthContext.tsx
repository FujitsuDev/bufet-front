import * as SecureStore from 'expo-secure-store';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

import { endSession, getProfile, refreshSession, type Profile, type Session } from '@/api/auth';

const storageKey = 'bufet.refresh-token';

interface AuthContextType {
  isAuthenticated: boolean;
  restoring: boolean;
  role: Profile["role"];
  userId: Profile["sub"];
  accessToken: string | null;
  login: (session: Session) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile>();
  const [restoring, setRestoring] = useState(true);

  const login = useCallback(async (next: Session) => {
    const profile = await getProfile(next.access_token);
    if (await SecureStore.isAvailableAsync()) {
      await SecureStore.setItemAsync(storageKey, next.refresh_token);
    }
    setProfile(profile);
    setSession(next);
  }, []);

  useEffect(() => {
    async function restore() {
      if (!(await SecureStore.isAvailableAsync())) return;
      const token = await SecureStore.getItemAsync(storageKey);
      if (!token) return;
      const next = await refreshSession(token);
      if (next) await login(next);
      else await SecureStore.deleteItemAsync(storageKey);
    }
    restore().catch(() => undefined).finally(() => setRestoring(false));
  }, [login]);

  useEffect(() => {
    if (!session) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const next = await refreshSession(session.refresh_token);
        if (!active) return;
        if (next) await login(next);
        else {
          setSession(null);
          if (await SecureStore.isAvailableAsync()) await SecureStore.deleteItemAsync(storageKey);
        }
      } catch {
        if (active) setSession(null);
      }
    }, Math.max(1000, (session.expires_in - 30) * 1000));
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [session, login]);

  const logout = async () => {
    setSession(null);
    if (await SecureStore.isAvailableAsync()) await SecureStore.deleteItemAsync(storageKey);
    if (session) await endSession(session.refresh_token).catch(() => undefined);
  };

  return (
    <AuthContext.Provider value={{
      isAuthenticated: session !== null,
      accessToken: session?.access_token ?? null,
      restoring,
      role: session ? profile?.role : undefined,
      userId: session ? profile?.sub : undefined,
      login,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
