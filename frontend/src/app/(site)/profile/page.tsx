"use client";

import { PageHeader } from "@/components/common/page-header";
import { Section } from "@/components/common/section";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/states";
import { AvatarEditor } from "@/components/profile/avatar-editor";
import { TicketRow } from "@/components/tickets/ticket-row";
import { parseApiDate } from "@/lib/format";
import { ROLE_LABEL } from "@/lib/rbac";
import { useWorkspace } from "@/lib/use-workspace";
import { useAuthStore } from "@/store/auth-store";
import { assigneesOf } from "@/lib/ticket-meta";

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const { projects, tickets, loading, error, reload } = useWorkspace();

  if (!user) return null;

  const projectName = new Map(projects.map((p) => [p.id, p.name]));
  const assigned = tickets.filter((t) => assigneesOf(t).some((a) => a.id === user.id));
  const open = assigned.filter((t) => t.status !== "done");
  const created = tickets.filter((t) => t.created_by === user.id);
  const byRecent = (a: { updated_at: string }, b: { updated_at: string }) =>
    parseApiDate(b.updated_at).getTime() - parseApiDate(a.updated_at).getTime();

  const stats = [
    { label: "Open, assigned to you", value: open.length },
    { label: "Completed", value: assigned.length - open.length },
    ...(user.role === "member"
      ? []
      : [
          { label: "Tickets you created", value: created.length },
          {
            label: "Projects you lead",
            value: projects.filter((p) => p.created_by === user.id && p.status === "active").length,
          },
        ]),
  ];

  return (
    <>
      <div className="mb-2 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <AvatarEditor />
        <div className="min-w-0 flex-1">
          <PageHeader
            title={user.full_name}
            description={`${ROLE_LABEL[user.role]}, ${user.department}`}
          />
        </div>
      </div>

      <dl className="mb-12 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">Roll number</dt>
        <dd className="tabular-nums">{user.roll_no}</dd>
        <dt className="text-muted-foreground">Email</dt>
        <dd>
          <a href={`mailto:${user.email}`} className="underline decoration-border underline-offset-4 hover:decoration-foreground">
            {user.email}
          </a>
        </dd>
      </dl>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="space-y-12">
          <dl className="grid grid-cols-2 gap-6 border-y py-6 sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt className="text-sm text-muted-foreground">{stat.label}</dt>
                <dd className="mt-1 font-display text-3xl">{loading ? "–" : stat.value}</dd>
              </div>
            ))}
          </dl>

          <Section title="Your open tickets">
            {loading ? (
              <LoadingRows rows={3} />
            ) : open.length ? (
              <div className="divide-y">
                {[...open].sort(byRecent).map((ticket) => (
                  <TicketRow key={ticket.id} ticket={ticket} projectName={projectName.get(ticket.project_id)} />
                ))}
              </div>
            ) : (
              <EmptyState
                title="No open tickets"
                description="Tickets assigned to you will be listed here until they're done."
              />
            )}
          </Section>
        </div>
      )}
    </>
  );
}
