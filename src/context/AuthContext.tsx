import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { ROUTES } from '../utils/routes';

const RETURN_TO_STORAGE_KEY = 'wanderly_auth_return_to';

export interface AuthUserProfile {
  id: string;
  email: string;
  fullName: string;
  firstName: string;
  avatarUrl: string;
  provider: string;
}

interface AuthContextValue {
  user: User | null;
  profile: AuthUserProfile | null;
  session: Session | null;
  loading: boolean;
  signingIn: boolean;
  authError: string;
  isConfigured: boolean;
  clearAuthError: () => void;
  signInWithGoogle: (returnTo?: string) => Promise<void>;
  signOut: () => Promise<void>;
  consumeReturnTo: () => string;
  /**
   * Modular token accessor reserved for future backend JWT verification
   * when migrating persistence to Supabase PostgreSQL.
   */
  getAccessToken: () => string | null;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function extractProfile(user: User | null): AuthUserProfile | null {
  if (!user) return null;
  const meta = (user.user_metadata || {}) as Record<string, unknown>;
  const fullName =
    String(meta.full_name || meta.name || user.email?.split('@')[0] || 'Traveler').trim();
  const firstName = fullName.split(/\s+/)[0] || 'Traveler';
  const avatarUrl = String(meta.avatar_url || meta.picture || '').trim();
  const provider = String(user.app_metadata?.provider || 'google');

  return {
    id: user.id,
    email: user.email || '',
    fullName,
    firstName,
    avatarUrl,
    provider,
  };
}

function sanitizeReturnPath(path?: string): string {
  if (!path || !path.startsWith('/') || path.startsWith('//')) {
    return ROUTES.dashboard;
  }
  if (path === ROUTES.login || path === ROUTES.authCallback) {
    return ROUTES.dashboard;
  }
  return path;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(error.message);
        }
        if (data.session) {
          setSession(data.session);
          setUser(data.session.user);
          setLoading(false);
        } else if (!window.location.search.includes('code=')) {
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setAuthError(err instanceof Error ? err.message : 'Unable to restore login session.');
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'INITIAL_SESSION' && !nextSession && window.location.search.includes('code=')) {
        // Wait for PKCE code exchange to complete before marking auth as resolved
        return;
      }
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const clearAuthError = useCallback(() => setAuthError(''), []);

  const signInWithGoogle = useCallback(async (returnTo?: string) => {
    if (!supabase) {
      setAuthError(
        'Supabase authentication is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.'
      );
      return;
    }

    setAuthError('');
    setSigningIn(true);
    try {
      const target = sanitizeReturnPath(returnTo);
      sessionStorage.setItem(RETURN_TO_STORAGE_KEY, target);

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}${ROUTES.authCallback}`,
          queryParams: {
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        setAuthError(error.message);
        setSigningIn(false);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in could not be started.');
      setSigningIn(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    setAuthError('');
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthError(error.message);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to sign out.');
    } finally {
      sessionStorage.removeItem(RETURN_TO_STORAGE_KEY);
    }
  }, []);

  const consumeReturnTo = useCallback(() => {
    const stored = sessionStorage.getItem(RETURN_TO_STORAGE_KEY) || undefined;
    sessionStorage.removeItem(RETURN_TO_STORAGE_KEY);
    return sanitizeReturnPath(stored);
  }, []);

  const getAccessToken = useCallback(() => session?.access_token ?? null, [session]);

  const profile = useMemo(() => extractProfile(user), [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      session,
      loading,
      signingIn,
      authError,
      isConfigured: isSupabaseConfigured,
      clearAuthError,
      signInWithGoogle,
      signOut,
      consumeReturnTo,
      getAccessToken,
    }),
    [
      user,
      profile,
      session,
      loading,
      signingIn,
      authError,
      clearAuthError,
      signInWithGoogle,
      signOut,
      consumeReturnTo,
      getAccessToken,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
