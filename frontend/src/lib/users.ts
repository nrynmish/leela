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

/** Upload a profile photo (already resized by `squarePhoto`). */
export function uploadAvatar(photo: Blob): Promise<User> {
  return apiFetch("/users/me/avatar", {
    method: "PUT",
    body: photo,
    headers: { "Content-Type": photo.type },
  });
}

export function removeAvatar(): Promise<User> {
  return apiFetch("/users/me/avatar", { method: "DELETE" });
}

export function avatarUrl(userId: number, version: number): string {
  return `/api/users/${userId}/avatar?v=${version}`;
}

/**
 * Crop a picked image to its centre square and shrink it to 256 px, so
 * uploads are small (about 20 KB) whatever the phone camera produced.
 */
export async function squarePhoto(file: File, size = 256): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can't resize photos.");
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  // Safari can't encode WebP and quietly returns a PNG instead.
  const webp = await encode("image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpeg = await encode("image/jpeg");
  if (!jpeg) throw new Error("Couldn't read that photo.");
  return jpeg;
}
