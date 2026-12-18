import type { User, UserRole } from "@/types/auth";

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Admin",
  head: "Head",
  member: "Member",
};

export type Permission =
  | "project:view"
  | "project:create"
  | "project:edit"
  | "project:delete"
  | "project:comment"
  | "ticket:view"
  | "ticket:create"
  | "ticket:edit"
  | "ticket:delete"
  | "ticket:status"
  | "ticket:deadline"
  | "ticket:review"
  | "event:create"
  | "event:edit";

interface TicketLike {
  created_by: number | null;
}

export function can(
  user: User | null,
  permission: Permission,
  ticket?: TicketLike,
): boolean {
  if (!user) {
    return false;
  }

  switch (permission) {
    case "project:view":
    case "project:comment":
    case "ticket:view":
      return true;

    case "project:create":
    case "project:edit":
      return (
        user.role === "admin" ||
        user.role === "head"
      );

    case "project:delete":
      return user.role === "admin";

    case "ticket:create":
      return (
        user.role === "admin" ||
        user.role === "head"
      );

    // Mirrors the API: heads edit, re-date and delete only tickets they
    // created; status moves are admin-only; members never review.
    case "ticket:edit":
    case "ticket:deadline":
    case "ticket:delete":
      return (
        user.role === "admin" ||
        (
          user.role === "head" &&
          ticket?.created_by === user.id
        )
      );

    case "ticket:status":
      return user.role === "admin";

    case "ticket:review":
      return (
        user.role === "admin" ||
        user.role === "head"
      );

    // Mirrors the API: heads add events and change their own; admins
    // change any. Members read the calendar.
    case "event:create":
      return user.role === "admin" || user.role === "head";

    case "event:edit":
      return (
        user.role === "admin" ||
        (user.role === "head" && ticket?.created_by === user.id)
      );

    default:
      return false;
  }
}

export function canAssign(assigner: User, assignee: User): boolean {
  if (assigner.role === "admin") {
    return assignee.role === "head" || assignee.role === "member";
  }
  if (assigner.role === "head") {
    return assignee.role === "member" && assignee.department === assigner.department;
  }
  return false;
}