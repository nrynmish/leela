import { apiFetch } from "@/lib/api";
import type {
  LoginRequest,
  RegisterRequest,
  TokenResponse,
  User,
} from "@/types/auth";

export function login(payload: LoginRequest): Promise<TokenResponse> {
  return apiFetch("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Creates a pending account; an admin has to approve it before login. */
export function register(payload: RegisterRequest): Promise<User> {
  return apiFetch("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function logout(): Promise<void> {
  return apiFetch("/auth/logout", { method: "POST" });
}

export function logoutEverywhere(): Promise<void> {
  return apiFetch("/auth/logout-everywhere", { method: "POST" });
}

export function getCurrentUser(): Promise<User> {
  return apiFetch("/users/me");
}

/** Flag the account for a reset. Same answer whether or not it exists. */
export async function forgotPassword(rollNo: string): Promise<void> {
  await apiFetch("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ roll_no: rollNo }),
  });
}

/** Set a new password. Signs out every other session. */
export function changePassword(payload: {
  current_password?: string;
  new_password: string;
}): Promise<TokenResponse> {
  return apiFetch("/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
