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

export function StatusLabel({ status }: { status: TicketStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <StatusDot status={status} />
      {STATUS_META[status].label}
    </span>
  );
}

/** Four rising bars, filled to the priority level, like a signal meter. */
export function PriorityMark({
  priority,
  showLabel = false,
}: {
  priority: Priority;
  showLabel?: boolean;
}) {
  const { level, label } = PRIORITY_META[priority];
  const urgent = priority === "urgent";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs",
        urgent ? "font-medium text-signal-ink" : "text-muted-foreground",
      )}
      title={`${label} priority`}
    >
      <span aria-hidden className="flex h-3 items-end gap-px">
        {[1, 2, 3, 4].map((bar) => (
          <span
            key={bar}
            className={cn(
              "w-[3px] rounded-[1px]",
              bar <= level
                ? urgent
                  ? "bg-signal"
                  : "bg-foreground/70"
                : "bg-border",
            )}
            style={{ height: `${bar * 25}%` }}
          />
        ))}
      </span>
      {showLabel ? label : <span className="sr-only">{label} priority</span>}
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
          className="rounded-sm bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
        >
          {label}
        </span>
      ))}
    </span>
  );
}

/** Ticket deadline in IST, flagged when it is close or past. */
export function TicketDeadline({
  ticket,
  className,
}: {
  ticket: Pick<Ticket, "deadline" | "status" | "submitted_at">;
  className?: string;
}) {
  if (!ticket.deadline) {
    return null;
  }

  const hoursLeft = hoursUntil(ticket.deadline);
  const live =
    !ticket.submitted_at && ticket.status !== "done" && ticket.status !== "review";
  const overdue = live && hoursLeft < 0;
  const soon = live && hoursLeft >= 0 && hoursLeft <= 48;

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
        <UserAvatar key={a.id} name={a.name} size="sm" className="ring-2 ring-card" />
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
