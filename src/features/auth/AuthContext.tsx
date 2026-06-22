import { useCallback, useEffect, useMemo, useState } from "react";
import type { PropsWithChildren } from "react";
import { supabase } from "@/services/supabase/client";
import {
  getCurrentUserProfile,
  signInWithEmailAndPassword,
  signOut as signOutFromSupabase,
} from "@/features/auth/auth.service";
import { AuthContext, type AuthContextValue } from "@/features/auth/auth-context";
import type { AuthProfile, AuthState } from "@/features/auth/types";

export function AuthProvider({ children }: PropsWithChildren) {
  const [authState, setAuthState] = useState<AuthState>({
    isLoading: true,
    session: null,
    user: null,
    profile: null,
    role: null,
  });

  const setProfile = useCallback((profile: AuthProfile | null) => {
    setAuthState((currentState) => ({
      ...currentState,
      profile,
      role: profile?.role ?? null,
    }));
  }, []);

  const refreshProfile = useCallback(async () => {
    const profile = await getCurrentUserProfile();
    setProfile(profile);
    return profile;
  }, [setProfile]);

  useEffect(() => {
    let isMounted = true;

    async function loadSession() {
      try {
        const { data } = await supabase.auth.getSession();
        const session = data.session;
        const profile = session ? await getCurrentUserProfile() : null;

        if (!isMounted) {
          return;
        }

        setAuthState({
          isLoading: false,
          session,
          user: session?.user ?? null,
          profile,
          role: profile?.role ?? null,
        });
      } catch {
        if (!isMounted) {
          return;
        }

        setAuthState({
          isLoading: false,
          session: null,
          user: null,
          profile: null,
          role: null,
        });
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthState((currentState) => ({
        ...currentState,
        isLoading: false,
        session,
        user: session?.user ?? null,
        profile: session ? currentState.profile : null,
        role: session ? currentState.role : null,
      }));

      if (session) {
        void getCurrentUserProfile().then(setProfile).catch(() => setProfile(null));
      }
    });

    void loadSession();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [setProfile]);

  const login = useCallback(
    async (credentials: { email: string; password: string }) => {
      const { session } = await signInWithEmailAndPassword(credentials);

      setAuthState((currentState) => ({
        ...currentState,
        session,
        user: session?.user ?? null,
      }));

      const profile = await refreshProfile();

      if (!profile) {
        await signOutFromSupabase();
        throw new Error("Usuário autenticado sem perfil de acesso cadastrado.");
      }

      return profile;
    },
    [refreshProfile]
  );

  const logout = useCallback(async () => {
    await signOutFromSupabase();
    setAuthState({
      isLoading: false,
      session: null,
      user: null,
      profile: null,
      role: null,
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...authState,
      login,
      logout,
      refreshProfile,
    }),
    [authState, login, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
