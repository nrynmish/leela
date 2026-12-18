import { apiFetch } from "@/lib/api";
import { toApiIstTimestamp } from "@/lib/ist";
import type {
  BulkTicketCreateResponse,
  Ticket,
  TicketCreate,
  TicketUpdate,
} from "@/lib/types";

export type {
  AssignmentMode,
  BulkTicketCreateResponse,
  Ticket,
  TicketAssignee,
  TicketCreate,
  TicketDeadlineHistory,
  TicketUpdate,
} from "@/lib/types";

function withApiDeadline<T extends { deadline?: string | null }>(payload: T): T {
  if (!("deadline" in payload)) {
    return payload;
  }

  return { ...payload, deadline: toApiIstTimestamp(payload.deadline) };
}

export function getTickets(): Promise<Ticket[]> {
  return apiFetch("/tickets");
}

export function createTicket(payload: TicketCreate): Promise<Ticket> {
  return apiFetch("/tickets", {
    method: "POST",
    body: JSON.stringify(withApiDeadline(payload)),
  });
}

/** One ticket per assignee ("individual") or one shared ticket ("common"). */
export function createBulkTickets(
  payload: TicketCreate,
): Promise<BulkTicketCreateResponse> {
  return apiFetch("/tickets/bulk", {
    method: "POST",
    body: JSON.stringify(withApiDeadline(payload)),
  });
}

export function updateTicket(
  id: number,
  payload: TicketUpdate,
): Promise<Ticket> {
  return apiFetch(`/tickets/${id}`, {
    method: "PATCH",
    body: JSON.stringify(withApiDeadline(payload)),
  });
}

export async function deleteTicket(id: number): Promise<void> {
  await apiFetch(`/tickets/${id}`, { method: "DELETE" });
}

export function submitTicketForReview(
  id: number,
  driveLink?: string | null,
): Promise<Ticket> {
  return apiFetch(`/tickets/${id}/submit-review`, {
    method: "POST",
    body: JSON.stringify({ drive_link: driveLink || null }),
  });
}

export function reviewTicket(
  id: number,
  decision: "approve" | "request_changes",
  feedback?: string | null,
): Promise<Ticket> {
  return apiFetch(`/tickets/${id}/review`, {
    method: "POST",
    body: JSON.stringify({ decision, feedback: feedback || null }),
  });
}

export function updateTicketDeadline(
  id: number,
  deadline: string | null,
  reason?: string | null,
): Promise<Ticket> {
  return apiFetch(`/tickets/${id}/deadline`, {
    method: "PATCH",
    body: JSON.stringify({
      deadline: toApiIstTimestamp(deadline),
      reason: reason || null,
    }),
  });
}
