import { apiFetch } from "@/lib/api";
import type { User, UserRole } from "@/types/auth";

export type UserRoleUpdate = {
  role: UserRole;
  department: string | null;
};

/** Teams a user can belong to. */
export const DEPARTMENTS = [
  "Software",
  "Mechanical",
  "Electrical",
  "Research and Outreach",
] as const;

/** Approved users, for assignment pickers. */
export function getUsers(): Promise<User[]> {
  return apiFetch("/users");
}

/** Every account, any status. Admin only. */
export function getAdminUsers(): Promise<User[]> {
  return apiFetch("/admin/users");
}

export function updateUserDepartment(
  userId: number,
  department: string,
): Promise<User> {
  return apiFetch(`/admin/users/${userId}/department`, {
    method: "PATCH",
    body: JSON.stringify({ department }),
  });
}

export function updateUserRole(
  userId: number,
  payload: UserRoleUpdate,
): Promise<User> {
  return apiFetch(`/admin/users/${userId}/role`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteUser(userId: number): Promise<void> {
  await apiFetch(`/admin/users/${userId}`, { method: "DELETE" });
}

/** Give someone a one-time password. They choose their own on sign-in. */
export async function resetUserPassword(userId: number): Promise<string> {
  const result = await apiFetch<{ temporary_password: string }>(
    `/admin/users/${userId}/reset-password`,
    { method: "POST" },
  );
  return result.temporary_password;
}
