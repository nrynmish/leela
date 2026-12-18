import type { Option } from "@/components/common/form-field";
import { canAssign } from "@/lib/rbac";
import { PRIORITIES, TICKET_STATUSES } from "@/lib/ticket-meta";
import type { Project, TicketAssignee } from "@/lib/types";
import type { User } from "@/types/auth";

export const UNASSIGNED = "unassigned";

export const statusOptions: Option[] = TICKET_STATUSES.map((s) => ({
  value: s.value,
  label: s.label,
}));

/** Review and done are reached through the review flow, not set directly. */
export const creationStatusOptions: Option[] = statusOptions.filter((o) =>
  ["backlog", "todo", "in-progress"].includes(o.value),
);

export const priorityOptions: Option[] = PRIORITIES.map((p) => ({
  value: p.value,
  label: p.label,
}));

export function projectOptions(projects: Project[]): Option[] {
  return projects.map((p) => ({ value: String(p.id), label: p.name }));
}

/**
 * People the current user may assign to. The ticket's existing assignee is
 * kept in the list so the field still shows who it is.
 */
export function assigneeOptions(
  currentUser: User | null,
  users: User[],
  current?: TicketAssignee | null,
): Option[] {
  const options: Option[] = [{ value: UNASSIGNED, label: "Unassigned" }];

  for (const user of users) {
    if (currentUser && canAssign(currentUser, user)) {
      options.push({ value: String(user.id), label: user.full_name });
    }
  }

  if (current && !options.some((o) => o.value === String(current.id))) {
    options.push({ value: String(current.id), label: current.name });
  }

  return options;
}
