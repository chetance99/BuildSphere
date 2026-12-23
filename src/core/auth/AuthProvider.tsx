import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { AuthContext, type AuthContextValue } from "./authContext";

function clearClientStorage(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && (key.startsWith("sb-") || key.startsWith("bs:"))) {
        keys.push(key);
      }
    }
    keys.forEach((key) => window.localStorage.removeItem(key));
    window.sessionStorage.clear();
  } catch {
    // Storage can be unavailable in private browsing modes; ignore.
  }
}

function isExpired(session: Session): boolean {
  if (!session.expires_at) return false;
  return session.expires_at * 1000 <= Date.now();
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const lastManualSignOutRef = useRef(0);

  const applySession = useCallback((next: Session | null) => {
    sessionRef.current = next;
    setSession(next);
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        const current = data.session;
        if (current && isExpired(current)) {
          void supabase.auth.signOut({ scope: "local" });
          applySession(null);
          setNotice("Your session has expired. Please sign in again.");
        } else {
          applySession(current);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        applySession(null);
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      if (event === "SIGNED_OUT") {
        const hadSession = sessionRef.current !== null;
        const isManual = Date.now() - lastManualSignOutRef.current < 5000;
        applySession(null);
        setLoading(false);
        if (!isManual && hadSession) {
          setNotice("You were signed out or your session expired. Please sign in again.");
        }
        return;
      }

      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") {
        applySession(nextSession);
        setLoading(false);
        if (event === "SIGNED_IN") setNotice(null);
      }
    });

    const handleStorage = (event: StorageEvent) => {
      if (!event.key || !event.key.startsWith("sb-")) return;
      if (event.newValue === null) {
        if (sessionRef.current) {
          applySession(null);
          setNotice("You were signed out in another tab. Please sign in again.");
        }
        return;
      }
      supabase.auth
        .getSession()
        .then(({ data }) => {
          if (active) applySession(data.session);
        })
        .catch(() => undefined);
    };

    const handleFocus = () => {
      supabase.auth
        .getSession()
        .then(({ data }) => {
          if (!active) return;
          if (data.session && isExpired(data.session)) {
            void supabase.auth.signOut({ scope: "local" });
            applySession(null);
            setNotice("Your session has expired. Please sign in again.");
          }
        })
        .catch(() => undefined);
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", handleFocus);
    const interval = window.setInterval(handleFocus, 60_000);

    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocus);
      window.clearInterval(interval);
    };
  }, [applySession]);

  const signOut = useCallback(async () => {
    lastManualSignOutRef.current = Date.now();
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
      }
    } catch {
      try {
        await supabase.auth.signOut({ scope: "local" });
      } catch {
        // Local sign-out still happens below.
      }
    } finally {
      clearClientStorage();
      applySession(null);
      setNotice(null);
    }
  }, [applySession]);

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      notice,
      signOut,
      clearNotice,
    }),
    [session, loading, notice, signOut, clearNotice]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
