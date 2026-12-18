import { TICKET_STATUSES } from "@/lib/ticket-meta";
import type { Ticket } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Every ticket in the workspace, laid end to end by status.
 * The proportions show where work is piling up.
 */
export function Pipeline({
  tickets,
  loading,
}: {
  tickets: Ticket[];
  loading: boolean;
}) {
  const total = tickets.length;
  const counts = TICKET_STATUSES.map((status) => ({
    ...status,
    count: tickets.filter((ticket) => ticket.status === status.value).length,
  }));

  return (
    <section aria-labelledby="pipeline-heading">
      <h2 id="pipeline-heading" className="sr-only">
        Tickets by status
      </h2>

      <div
        className={cn(
          "flex h-12 gap-1 sm:h-16",
          loading && "animate-pulse",
        )}
        role="img"
        aria-label={counts.map((s) => `${s.label}: ${s.count}`).join(", ")}
      >
        {loading || total === 0 ? (
          <div className="flex-1 rounded-md bg-muted" />
        ) : (
          counts
            .filter((s) => s.count > 0)
            .map((s) => (
              <div
                key={s.value}
                className={cn("min-w-2 rounded-md", s.color)}
                style={{ flexGrow: s.count }}
              />
            ))
        )}
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-x-4 gap-y-4 sm:grid-cols-5">
        {counts.map((s) => (
          <div key={s.value}>
            <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <span className={cn("size-2 rounded-full", s.color)} />
              {s.label}
            </dt>
            <dd className="mt-1 font-display text-2xl">
              {loading ? "–" : s.count}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
