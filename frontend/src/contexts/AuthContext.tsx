import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '@/services/api';
import { User } from '@/types';

interface AuthContextValue {
  user: User | null;
  permissions: string[];
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: Record<string, string>) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const refreshUser = useCallback(async () => {
    const token = localStorage.getItem('buildintel_access');
    if (!token) {
      setUser(null);
      setPermissions([]);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me/');
      setUser(data.user);
      setPermissions(data.permissions || []);
    } catch {
      localStorage.removeItem('buildintel_access');
      localStorage.removeItem('buildintel_refresh');
      setUser(null);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login/', { email, password });
    localStorage.setItem('buildintel_access', data.access);
    localStorage.setItem('buildintel_refresh', data.refresh);
    setUser(data.user);
    setPermissions(data.permissions || []);
    return data.user as User;
  };

  const register = async (payload: Record<string, string>) => {
    const { data } = await api.post('/auth/register/', payload);
    localStorage.setItem('buildintel_access', data.access);
    localStorage.setItem('buildintel_refresh', data.refresh);
    setUser(data.user);
    setPermissions(data.permissions || []);
    return data.user as User;
  };

  const logout = async () => {
    const refresh = localStorage.getItem('buildintel_refresh');
    try {
      await api.post('/auth/logout/', { refresh });
    } catch {
      // ignore sign-out network errors
    }
    localStorage.removeItem('buildintel_access');
    localStorage.removeItem('buildintel_refresh');
    setUser(null);
    setPermissions([]);
  };

  const hasPermission = (perm: string) => {
    if (!user) return false;
    if (user.role === 'super_admin') return true;
    return permissions.includes(perm);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        permissions,
        loading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
