export type UserRole =
  | "member"
  | "head"
  | "admin";

export type UserStatus =
  | "pending"
  | "approved"
  | "rejected";

export interface LoginRequest {
  roll_no: string;
  password: string;
}

export interface RegisterRequest {
  roll_no: string;
  email: string;
  full_name: string;
  department: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface User {
  id: number;
  roll_no: string;
  email: string;
  full_name: string;
  department: string;
  role: UserRole;
  status: UserStatus;
  /** On a temporary password from an admin; must choose a new one. */
  must_change_password?: boolean;
  /** Set when they have a photo; part of its URL so caches refresh. */
  avatar_version?: number | null;
  /** When they used "Forgot password?". Only in the admin list. */
  password_reset_requested_at?: string | null;
}