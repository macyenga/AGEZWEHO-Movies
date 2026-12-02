import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { hasActiveProSubscription } from '../lib/premium-content';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isPro, setIsPro] = useState(false);

  const checkAdminStatus = useCallback(async (userId) => {
    try {
      const { data } = await supabase.from('admins').select('id').eq('user_id', userId).maybeSingle();
      setIsAdmin(!!data);
    } catch {
      setIsAdmin(false);
    }
  }, []);

  const checkProStatus = useCallback(async (userId) => {
    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('id, status, expires_at')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('expires_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        setIsPro(hasActiveProSubscription(data));
      } else {
        setIsPro(false);
      }
    } catch {
      setIsPro(false);
    }
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const targetUser = session?.user || user;
      if (!targetUser?.id) {
        setIsAdmin(false);
        setIsPro(false);
        return false;
      }
      await Promise.all([
        checkAdminStatus(targetUser.id),
        checkProStatus(targetUser.id),
      ]);
      return true;
    } catch {
      return false;
    }
  }, [user, checkAdminStatus, checkProStatus]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!active) return;
      if (session?.user) {
        setUser(session.user);
        await Promise.all([
          checkAdminStatus(session.user.id),
          checkProStatus(session.user.id),
        ]);
      }
      if (active) setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        checkAdminStatus(session.user.id);
        checkProStatus(session.user.id);
      } else {
        setUser(null);
        setIsAdmin(false);
        setIsPro(false);
      }
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [checkAdminStatus, checkProStatus]);

  const applyClientSession = async (userData, sessionData) => {
    if (sessionData?.access_token && typeof supabase.auth.setSession === 'function') {
      try {
        await supabase.auth.setSession({
          access_token: sessionData.access_token,
          refresh_token: sessionData.refresh_token || '',
          user: sessionData.user || userData,
        });
      } catch {
        // ignore if client session hydration throws
      }
    }
    const resolvedUser = sessionData?.user || userData;
    if (resolvedUser) {
      setUser(resolvedUser);
      await Promise.all([
        checkAdminStatus(resolvedUser.id),
        checkProStatus(resolvedUser.id),
      ]);
    }
  };

  const login = async (identifier, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Invalid credentials');
    await applyClientSession(data.user, data.session);
    return data;
  };

  // Supports both signup({ name, email, phone, password }) and legacy signup(email, password, name)
  const signup = async (emailOrPayload, password, name) => {
    const payload =
      typeof emailOrPayload === 'object' && emailOrPayload !== null
        ? emailOrPayload
        : { email: emailOrPayload, password, name };

    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Signup failed');
    if (data.session || data.user) {
      await applyClientSession(data.user, data.session);
    }
    return data;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setIsAdmin(false);
    setIsPro(false);
  };

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, isPro, login, signup, logout, refreshAuthStatus }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
