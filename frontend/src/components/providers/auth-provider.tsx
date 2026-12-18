"use client";

import { useEffect } from "react";

import { SESSION_EXPIRED_EVENT } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const loadUser = useAuthStore((state) => state.loadUser);
  const clearSession = useAuthStore((state) => state.clearSession);

  useEffect(() => {
    // Earlier versions kept tokens in localStorage; remove any leftovers.
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");

    loadUser();
  }, [loadUser]);

  // When a token can't be refreshed, drop the session so the guard
  // sends the user back to sign in.
  useEffect(() => {
    window.addEventListener(SESSION_EXPIRED_EVENT, clearSession);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, clearSession);
  }, [clearSession]);

  return <>{children}</>;
}
