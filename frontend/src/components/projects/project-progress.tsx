import { TICKET_STATUSES } from "@/lib/ticket-meta";
import type { Ticket } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A thin pipeline bar for one project's tickets. */
export function ProjectProgress({
  tickets,
  className,
}: {
  tickets: Ticket[];
  className?: string;
}) {
  const done = tickets.filter((t) => t.status === "done").length;

  return (
    <div className={className}>
      <div className="flex h-1.5 gap-px overflow-hidden rounded-full bg-muted">
        {TICKET_STATUSES.map((status) => {
          const count = tickets.filter((t) => t.status === status.value).length;
          return count ? (
            <span
              key={status.value}
              className={cn(status.color)}
              style={{ flexGrow: count }}
            />
          ) : null;
        })}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
        {tickets.length === 0
          ? "No tickets yet"
          : `${done} of ${tickets.length} tickets done`}
      </p>
    </div>
  );
}
