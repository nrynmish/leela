import { create } from "zustand";

import { mightHaveSession, refreshSession, setAccessToken, setSessionHint } from "@/lib/api";
import {
  changePassword as setNewPassword,
  getCurrentUser,
  login,
  logout as endSession,
  logoutEverywhere,
} from "@/lib/auth";
import { resetWorkspace } from "@/lib/use-workspace";
import type { LoginRequest, User } from "@/types/auth";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginUser: (payload: LoginRequest) => Promise<void>;
  /** Restore the session from the refresh cookie, if there is one. */
  loadUser: () => Promise<void>;
  /** Sign out this browser. Pass `everywhere` to end every session. */
  logout: (options?: { everywhere?: boolean }) => Promise<void>;
  /** Set a new password; keeps this browser signed in. */
  changePassword: (payload: { current_password?: string; new_password: string }) => Promise<void>;
  /** Replace the signed-in user's details, e.g. after a new photo. */
  setUser: (user: User) => void;
  /** Forget the session locally, e.g. when the server already ended it. */
  clearSession: () => void;
}

const signedOut = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  loginUser: async (payload) => {
    const result = await login(payload);
    setAccessToken(result.access_token);
    setSessionHint(true);
    resetWorkspace();

    const user = await getCurrentUser();
    set({ user, isAuthenticated: true, isLoading: false });
  },

  loadUser: async () => {
    if (!mightHaveSession() || !(await refreshSession())) {
      set(signedOut);
      return;
    }

    try {
      const user = await getCurrentUser();
      set({ user, isAuthenticated: true, isLoading: false });
    } catch {
      setAccessToken(null);
      set(signedOut);
    }
  },

  logout: async ({ everywhere = false } = {}) => {
    try {
      await (everywhere ? logoutEverywhere() : endSession());
    } finally {
      // Sign out locally even if the server couldn't be reached.
      setAccessToken(null);
      setSessionHint(false);
      resetWorkspace();
      set(signedOut);
    }
  },

  changePassword: async (payload) => {
    const result = await setNewPassword(payload);
    setAccessToken(result.access_token);
    const user = await getCurrentUser();
    set({ user });
  },

  setUser: (user) => set({ user }),

  clearSession: () => {
    setAccessToken(null);
    setSessionHint(false);
    resetWorkspace();
    set(signedOut);
  },
}));
