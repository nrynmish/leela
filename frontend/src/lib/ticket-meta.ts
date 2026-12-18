import type { Priority, ProjectStatus, Ticket, TicketAssignee, TicketStatus } from "@/lib/types";

export const TICKET_STATUSES: {
  value: TicketStatus;
  label: string;
  /** Tailwind background class for the status colour. */
  color: string;
}[] = [
  { value: "backlog", label: "Backlog", color: "bg-status-backlog" },
  { value: "todo", label: "To do", color: "bg-status-todo" },
  { value: "in-progress", label: "In progress", color: "bg-status-progress" },
  { value: "review", label: "In review", color: "bg-status-review" },
  { value: "done", label: "Done", color: "bg-status-done" },
];

export const STATUS_META = Object.fromEntries(
  TICKET_STATUSES.map((status) => [status.value, status]),
) as Record<TicketStatus, (typeof TICKET_STATUSES)[number]>;

export const PRIORITIES: { value: Priority; label: string; level: number }[] = [
  { value: "low", label: "Low", level: 1 },
  { value: "medium", label: "Medium", level: 2 },
  { value: "high", label: "High", level: 3 },
  { value: "urgent", label: "Urgent", level: 4 },
];

export const PRIORITY_META = Object.fromEntries(
  PRIORITIES.map((priority) => [priority.value, priority]),
) as Record<Priority, (typeof PRIORITIES)[number]>;

export const PROJECT_STATUSES: { value: ProjectStatus; label: string }[] = [
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "done", label: "Completed" },
];

export function parseLabels(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((label) => label.trim())
        .filter(Boolean),
    ),
  ];
}

/** Everyone assigned to a ticket, including tickets from before shared assignment. */
export function assigneesOf(
  ticket: Pick<Ticket, "assignee" | "assignees">,
): TicketAssignee[] {
  if (ticket.assignees.length) return ticket.assignees;
  return ticket.assignee ? [ticket.assignee] : [];
}
