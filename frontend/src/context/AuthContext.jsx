import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [databaseMode, setDatabaseMode] = useState('sqlite');
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/api/auth/me');
      setUser(data.user);
      if (data.database_mode) setDatabaseMode(data.database_mode);
    } catch {
      setToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
    const handleUnauth = () => {
      setToken('');
      setUser(null);
    };
    window.addEventListener('medicare360:unauthorized', handleUnauth);
    return () => window.removeEventListener('medicare360:unauthorized', handleUnauth);
  }, [fetchMe]);

  const login = async (email, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setToken(data.token);
    setUser(data.user);
    if (data.database_mode) setDatabaseMode(data.database_mode);
    return data.user;
  };

  const register = async (fullName, email, password) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { full_name: fullName, email, password },
    });
    setToken(data.token);
    setUser(data.user);
    if (data.database_mode) setDatabaseMode(data.database_mode);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore signout error
    }
    setToken('');
    setUser(null);
  };

  const refreshUser = (nextUser) => setUser(nextUser);

  return (
    <AuthContext.Provider value={{ user, databaseMode, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
