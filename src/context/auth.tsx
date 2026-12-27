import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile, UserRole } from '@/lib/types';

interface AuthContextValue {
  session: Session | null;
  profile: Profile | null;
  role: UserRole | null;
  isLoading: boolean;
  isConfigured: boolean;
  profileError: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchProfileRow(userId: string): Promise<{ profile: Profile | null; error: string | null }> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    return { profile: null, error: error.message };
  }
  if (!data) {
    return {
      profile: null,
      error: 'No profile found for this account. Ask your admin to check the profiles table.',
    };
  }
  return { profile: data as Profile, error: null };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const authTransitionRef = useRef(false);

  const loadProfileForSession = useCallback(async (nextSession: Session | null) => {
    if (!nextSession?.user) {
      setProfile(null);
      setProfileError(null);
      return;
    }

    const result = await fetchProfileRow(nextSession.user.id);
    setProfile(result.profile);
    setProfileError(result.error);
  }, []);

  useEffect(() => {
    let active = true;

    if (!isSupabaseConfigured) {
      setIsLoading(false);
      return;
    }

    const init = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (!active) return;
        setSession(data.session);
        await loadProfileForSession(data.session);
      } catch (err) {
        if (!active) return;
        setProfileError(err instanceof Error ? err.message : 'Unable to restore your session.');
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void init();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active || authTransitionRef.current) return;
      if (!nextSession) {
        setSession(null);
        setProfile(null);
        setProfileError(null);
        return;
      }
      // Keep profile fetch non-blocking inside the callback to avoid Supabase auth deadlocks.
      setTimeout(() => {
        if (!active || authTransitionRef.current) return;
        void (async () => {
          const result = await fetchProfileRow(nextSession.user.id);
          if (!active || authTransitionRef.current) return;
          setSession(nextSession);
          setProfile(result.profile);
          setProfileError(result.error);
        })();
      }, 0);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfileForSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return {
        error:
          'Supabase is not configured. Copy .env.example to .env and add your project URL and publishable key.',
      };
    }

    authTransitionRef.current = true;
    setProfileError(null);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { error: error.message };
      }

      if (data.session?.user) {
        const profileResult = await fetchProfileRow(data.session.user.id);
        if (profileResult.error || !profileResult.profile) {
          const message =
            profileResult.error ??
            'Unable to load your profile. Ask your admin to verify your account.';
          await supabase.auth.signOut();
          setSession(null);
          setProfile(null);
          setProfileError(message);
          return { error: message };
        }
        // Update session and profile together so Stack.Protected transitions once.
        setProfile(profileResult.profile);
        setSession(data.session);
      }

      return { error: null };
    } finally {
      authTransitionRef.current = false;
    }
  }, []);

  const signUp = useCallback(async (fullName: string, email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return {
        error:
          'Supabase is not configured. Copy .env.example to .env and add your project URL and publishable key.',
      };
    }

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    authTransitionRef.current = true;
    setProfileError(null);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
          },
        },
      });

      if (error) {
        return { error: error.message };
      }

      // If email confirmation is enabled in Supabase, no session is returned yet.
      if (!data.session?.user) {
        return { error: null, needsEmailConfirmation: true };
      }

      // Fetch the profile created by the handle_new_user trigger (retry briefly if still committing).
      let profileResult = await fetchProfileRow(data.session.user.id);
      if (!profileResult.profile && !profileResult.error?.includes('permission')) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        profileResult = await fetchProfileRow(data.session.user.id);
      }

      if (profileResult.error || !profileResult.profile) {
        const message =
          profileResult.error ??
          'Account created, but your profile could not be loaded. Try signing in again.';
        await supabase.auth.signOut();
        setSession(null);
        setProfile(null);
        setProfileError(message);
        return { error: message };
      }

      // Update session and profile together so Stack.Protected transitions once.
      setProfile(profileResult.profile);
      setSession(data.session);
      return { error: null, needsEmailConfirmation: false };
    } finally {
      authTransitionRef.current = false;
    }
  }, []);

  const signOut = useCallback(async () => {
    authTransitionRef.current = true;
    try {
      await supabase.auth.signOut();
    } finally {
      // Clear session and profile together so Stack.Protected transitions directly to login.
      setSession(null);
      setProfile(null);
      setProfileError(null);
      authTransitionRef.current = false;
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    await loadProfileForSession(session);
  }, [loadProfileForSession, session]);

  const role: UserRole | null = profile?.role ?? null;

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        role,
        isLoading,
        isConfigured: isSupabaseConfigured,
        profileError,
        signIn,
        signUp,
        signOut,
        refreshProfile,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
