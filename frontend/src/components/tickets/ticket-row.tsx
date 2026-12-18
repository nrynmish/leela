import Link from "next/link";

import type { Ticket } from "@/lib/types";
import { cn } from "@/lib/utils";

import { assigneesOf } from "@/lib/ticket-meta";
import {
  AssigneeStack,
  DueChip,
  PriorityMark,
  StatusLozenge,
  TaskIcon,
  TicketKey,
  UnassignedAvatar,
} from "./ticket-marks";

/** One ticket on a line, like a row in an issue list. Opens the ticket. */
export function TicketRow({
  ticket,
  projectName,
  className,
}: {
  ticket: Ticket;
  projectName?: string;
  className?: string;
}) {
  const people = assigneesOf(ticket);

  return (
    <Link
      href={`/tickets?ticket=${ticket.id}`}
      className={cn(
        "group flex items-center gap-3 px-3 py-2 outline-none hover:bg-muted/60 focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        className,
      )}
    >
      <TaskIcon />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm group-hover:text-primary">{ticket.title}</span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <TicketKey ticket={ticket} />
          {projectName && (
            <>
              <span aria-hidden>in</span>
              <span className="truncate">{projectName}</span>
            </>
          )}
        </span>
      </span>
      <span className="hidden sm:block">
        <DueChip ticket={ticket} />
      </span>
      <PriorityMark priority={ticket.priority} />
      <StatusLozenge status={ticket.status} className="hidden md:inline-flex" />
      {people.length ? <AssigneeStack assignees={people} max={2} /> : <UnassignedAvatar />}
    </Link>
  );
}
