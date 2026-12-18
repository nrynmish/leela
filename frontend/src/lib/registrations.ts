import { apiFetch } from "@/lib/api";
import type { User } from "@/types/auth";

export function getPendingRegistrations(): Promise<User[]> {
  return apiFetch("/admin/registrations");
}

export function approveRegistration(userId: number): Promise<User> {
  return apiFetch(`/admin/registrations/${userId}/approve`, {
    method: "PATCH",
  });
}

export function rejectRegistration(userId: number): Promise<User> {
  return apiFetch(`/admin/registrations/${userId}/reject`, {
    method: "PATCH",
  });
}
