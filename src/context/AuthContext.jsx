import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);
const OTP_SESSION_STORAGE_KEY = 'og_admin_otp_session_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adminOtpVerified, setAdminOtpVerified] = useState(false);

  const verifyOtpSessionWithBackend = useCallback(async (authUser, userProfile) => {
    if (!supabase || !authUser || userProfile?.role !== 'owner') {
      setAdminOtpVerified(false);
      return false;
    }

    const token = sessionStorage.getItem(OTP_SESSION_STORAGE_KEY);
    if (!token) {
      setAdminOtpVerified(false);
      return false;
    }

    try {
      const { data, error } = await supabase.functions.invoke('admin-otp', {
        body: { action: 'status', otp_session_token: token },
      });
      const ok = Boolean(!error && data?.verified);
      if (!ok) {
        sessionStorage.removeItem(OTP_SESSION_STORAGE_KEY);
      }
      setAdminOtpVerified(ok);
      return ok;
    } catch {
      setAdminOtpVerified(false);
      return false;
    }
  }, []);

  const loadProfile = useCallback(
    async (authUser) => {
      if (!supabase || !authUser) {
        setProfile(null);
        setAdminOtpVerified(false);
        return null;
      }
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', authUser.id)
        .maybeSingle();
      const resolved = data || null;
      setProfile(resolved);
      if (resolved?.role === 'owner') {
        await verifyOtpSessionWithBackend(authUser, resolved);
      } else {
        setAdminOtpVerified(false);
      }
      return resolved;
    },
    [verifyOtpSessionWithBackend]
  );

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      const sessionUser = data?.session?.user || null;
      setUser(sessionUser);
      if (sessionUser) {
        await loadProfile(sessionUser);
      }
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const nextUser = session?.user || null;
      setUser(nextUser);
      if (nextUser) {
        await loadProfile(nextUser);
      } else {
        setProfile(null);
        setAdminOtpVerified(false);
        sessionStorage.removeItem(OTP_SESSION_STORAGE_KEY);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadProfile]);

  const signIn = async ({ email, password }) => {
    if (!supabase) throw new Error('Supabase is not configured yet.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    const loadedProfile = data?.user ? await loadProfile(data.user) : null;
    return { ...data, profile: loadedProfile };
  };

  const signUp = async ({ email, password, fullName, phone }) => {
    if (!supabase) throw new Error('Supabase is not configured yet.');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          phone,
        },
      },
    });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    if (!supabase) return;
    const token = sessionStorage.getItem(OTP_SESSION_STORAGE_KEY);
    if (token) {
      try {
        await supabase.functions.invoke('admin-otp', {
          body: { action: 'logout', otp_session_token: token },
        });
      } catch {
        // continue sign out
      }
    }
    sessionStorage.removeItem(OTP_SESSION_STORAGE_KEY);
    setAdminOtpVerified(false);
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const sendAdminOtp = async () => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.functions.invoke('admin-otp', {
      body: { action: 'send' },
    });
    if (error || data?.error) {
      throw new Error(data?.error || error?.message || 'Unable to send admin OTP.');
    }
    return data;
  };

  const verifyAdminOtp = async (otp) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.functions.invoke('admin-otp', {
      body: { action: 'verify', otp },
    });
    if (error || !data?.verified) {
      throw new Error(data?.error || error?.message || 'OTP verification failed.');
    }
    sessionStorage.setItem(OTP_SESSION_STORAGE_KEY, data.otp_session_token);
    setAdminOtpVerified(true);
    return data;
  };

  const logFailedAdminCredentials = async (email, reason) => {
    if (!supabase) return;
    try {
      await supabase.functions.invoke('admin-otp', {
        body: { action: 'log_failed_credentials', email, reason },
      });
    } catch {
      // ignore logging error
    }
  };

  const refreshProfile = async () => {
    if (user) return loadProfile(user);
    return null;
  };

  const value = {
    user,
    profile,
    loading,
    isOwner: profile?.role === 'owner',
    adminOtpVerified,
    signIn,
    signUp,
    signOut,
    sendAdminOtp,
    verifyAdminOtp,
    logFailedAdminCredentials,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
