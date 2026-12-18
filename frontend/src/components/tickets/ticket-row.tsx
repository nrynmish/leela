import Link from "next/link";

import { timeAgo } from "@/lib/format";
import type { Ticket } from "@/lib/types";
import { cn } from "@/lib/utils";

import { AssigneeStack, PriorityMark, StatusDot, TicketDeadline } from "./ticket-marks";
import { assigneesOf } from "@/lib/ticket-meta";

/** A compact one-line ticket, linking to it on the tickets page. */
export function TicketRow({
  ticket,
  projectName,
  className,
}: {
  ticket: Ticket;
  projectName?: string;
  className?: string;
}) {
  return (
    <Link
      href={`/tickets?ticket=${ticket.id}`}
      className={cn(
        "group grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-0.5 px-1 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <StatusDot status={ticket.status} />
      <span className="flex min-w-0 items-baseline gap-2">
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {ticket.key}
        </span>
        <span className="truncate text-sm group-hover:underline group-hover:decoration-border group-hover:underline-offset-4">
          {ticket.title}
        </span>
      </span>
      <span className="flex items-center gap-3">
        <PriorityMark priority={ticket.priority} />
        {assigneesOf(ticket).length ? (
          <AssigneeStack assignees={assigneesOf(ticket)} max={2} />
        ) : (
          <span className="size-6" />
        )}
      </span>
      <span />
      <span className="truncate text-xs text-muted-foreground">
        {projectName ? `${projectName}, ` : ""}updated {timeAgo(ticket.updated_at)}
        <TicketDeadline ticket={ticket} className="ml-3" />
      </span>
    </Link>
  );
}
