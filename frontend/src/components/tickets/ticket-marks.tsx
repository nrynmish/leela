import {
  CalendarClock,
  ChevronDown,
  ChevronsUp,
  ChevronUp,
  Equal,
} from "lucide-react";

import { UserAvatar } from "@/components/common/user-avatar";
import { hoursUntil } from "@/lib/format";
import { formatIstDateTime } from "@/lib/ist";
import { PRIORITY_META, STATUS_META } from "@/lib/ticket-meta";
import type {
  Priority,
  Ticket,
  TicketAssignee,
  TicketStatus,
} from "@/lib/types";
import { cn } from "@/lib/utils";

/** Lozenge styles per status: subtle fill, strong text. */
const LOZENGE: Record<TicketStatus, string> = {
  backlog: "bg-muted text-muted-foreground",
  todo: "bg-[#dcdfe4] text-[#44546f] dark:bg-[#38414a] dark:text-[#b6c2cf]",
  "in-progress": "bg-[#cce0ff] text-[#0c4ab0] dark:bg-[#09326c] dark:text-[#85b8ff]",
  review: "bg-[#dfd8fd] text-[#5e4db2] dark:bg-[#352c63] dark:text-[#b8acf6]",
  done: "bg-[#baf3db] text-[#216e4e] dark:bg-[#164b35] dark:text-[#7ee2b8]",
};

export function StatusDot({
  status,
  className,
}: {
  status: TicketStatus;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2 shrink-0 rounded-full",
        STATUS_META[status].color,
        className,
      )}
    />
  );
}

/** The status, as a lozenge. */
export function StatusLozenge({
  status,
  className,
}: {
  status: TicketStatus;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 max-w-full items-center rounded-[3px] px-1.5 text-[11px] leading-none font-bold whitespace-nowrap uppercase",
        LOZENGE[status],
        className,
      )}
    >
      {STATUS_META[status].label}
    </span>
  );
}

const PRIORITY_ICON = {
  urgent: { Icon: ChevronsUp, className: "text-[#c9372c] dark:text-[#f87168]" },
  high: { Icon: ChevronUp, className: "text-[#e2731f] dark:text-[#fea362]" },
  medium: { Icon: Equal, className: "text-[#b38600] dark:text-[#f5cd47]" },
  low: { Icon: ChevronDown, className: "text-[#1f5fd6] dark:text-[#579dff]" },
} as const;

/** Arrow for the priority: double up, up, level, down. */
export function PriorityMark({
  priority,
  showLabel = false,
}: {
  priority: Priority;
  showLabel?: boolean;
}) {
  const { label } = PRIORITY_META[priority];
  const { Icon, className } = PRIORITY_ICON[priority];

  return (
    <span className="inline-flex items-center gap-1.5 text-sm" title={`${label} priority`}>
      <Icon aria-hidden className={cn("size-4 shrink-0", className)} strokeWidth={2.5} />
      {showLabel ? label : <span className="sr-only">{label} priority</span>}
    </span>
  );
}

/** Every ticket is a task: the blue check square. */
export function TaskIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden className={cn("size-4 shrink-0", className)}>
      <rect width="16" height="16" rx="3" fill="#4688ec" />
      <path d="M4.5 8.2l2.3 2.3 4.7-5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TicketKey({ ticket, className }: { ticket: Pick<Ticket, "key" | "status">; className?: string }) {
  return (
    <span
      className={cn(
        "text-xs font-medium whitespace-nowrap text-muted-foreground tabular-nums",
        ticket.status === "done" && "line-through decoration-muted-foreground/60",
        className,
      )}
    >
      {ticket.key}
    </span>
  );
}

export function Labels({ labels }: { labels: string[] }) {
  if (labels.length === 0) return null;

  return (
    <span className="flex flex-wrap gap-1">
      {labels.map((label) => (
        <span
          key={label}
          className="rounded-[3px] border bg-card px-1.5 py-px text-xs text-foreground/80"
        >
          {label}
        </span>
      ))}
    </span>
  );
}

function deadlineState(ticket: Pick<Ticket, "deadline" | "status" | "submitted_at">) {
  if (!ticket.deadline) return null;
  const hoursLeft = hoursUntil(ticket.deadline);
  const live =
    !ticket.submitted_at && ticket.status !== "done" && ticket.status !== "review";
  return {
    hoursLeft,
    overdue: live && hoursLeft < 0,
    soon: live && hoursLeft >= 0 && hoursLeft <= 48,
  };
}

/** Ticket deadline in IST, flagged when it is close or past. */
export function TicketDeadline({
  ticket,
  className,
}: {
  ticket: Pick<Ticket, "deadline" | "status" | "submitted_at">;
  className?: string;
}) {
  const state = deadlineState(ticket);
  if (!ticket.deadline || !state) return null;
  const { hoursLeft, overdue, soon } = state;

  let text = `Due ${formatIstDateTime(ticket.deadline)}`;
  if (overdue) text = `Overdue since ${formatIstDateTime(ticket.deadline)}`;
  else if (soon && hoursLeft < 1) text = "Due within the hour";
  else if (soon) text = `Due in ${Math.round(hoursLeft)} h`;

  return (
    <span
      title={formatIstDateTime(ticket.deadline)}
      className={cn(
        "text-xs tabular-nums",
        overdue || soon ? "font-medium text-signal-ink" : "text-muted-foreground",
        className,
      )}
    >
      {text}
    </span>
  );
}

/** Compact due-date chip for board cards. */
export function DueChip({
  ticket,
}: {
  ticket: Pick<Ticket, "deadline" | "status" | "submitted_at">;
}) {
  const state = deadlineState(ticket);
  if (!ticket.deadline || !state) return null;
  const { overdue, soon } = state;
  const date = new Date(ticket.deadline).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });

  return (
    <span
      title={`${overdue ? "Overdue: due" : "Due"} ${formatIstDateTime(ticket.deadline)}`}
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-[3px] border px-1.5 text-[11px] font-medium tabular-nums",
        overdue
          ? "border-transparent bg-[#ffd5d2] text-[#ae2e24] dark:bg-[#5d1f1a] dark:text-[#fd9891]"
          : soon
            ? "border-transparent bg-[#fff7d6] text-[#7f5f01] dark:bg-[#533f04] dark:text-[#f5cd47]"
            : "bg-card text-muted-foreground",
      )}
    >
      <CalendarClock aria-hidden className="size-3" />
      {date}
    </span>
  );
}

/** Stacked avatars for every assignee of a ticket. */
export function AssigneeStack({
  assignees,
  max = 3,
}: {
  assignees: TicketAssignee[];
  max?: number;
}) {
  if (assignees.length === 0) {
    return null;
  }

  const shown = assignees.slice(0, max);
  const extra = assignees.length - shown.length;

  return (
    <span
      className="inline-flex items-center -space-x-1"
      title={assignees.map((a) => a.name).join(", ")}
    >
      {shown.map((a) => (
        <UserAvatar key={a.id} name={a.name} userId={a.id} size="sm" className="ring-2 ring-card" />
      ))}
      {extra > 0 && (
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-muted text-[10px] font-medium ring-2 ring-card">
          +{extra}
        </span>
      )}
      <span className="sr-only">Assigned to {assignees.map((a) => a.name).join(", ")}</span>
    </span>
  );
}

/** Grey placeholder avatar for unassigned work. */
export function UnassignedAvatar() {
  return (
    <span
      title="Unassigned"
      className="inline-flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground"
    >
      <svg viewBox="0 0 16 16" aria-hidden className="size-3.5 fill-current">
        <circle cx="8" cy="5.5" r="3" />
        <path d="M2.5 14c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5z" />
      </svg>
      <span className="sr-only">Unassigned</span>
    </span>
  );
}
