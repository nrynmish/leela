"use client";

import Link from "next/link";

import { PageHeader } from "@/components/common/page-header";
import { Section } from "@/components/common/section";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/states";
import { Pipeline } from "@/components/dashboard/pipeline";
import { Deadline } from "@/components/projects/deadline";
import { ProjectProgress } from "@/components/projects/project-progress";
import { TicketRow } from "@/components/tickets/ticket-row";
import { PRIORITY_META, assigneesOf } from "@/lib/ticket-meta";
import { parseApiDate } from "@/lib/format";
import { can } from "@/lib/rbac";
import type { Ticket } from "@/lib/types";
import { useWorkspace } from "@/lib/use-workspace";
import { useAuthStore } from "@/store/auth-store";

function plural(count: number, word: string) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const { projects, tickets, loading, error, reload } = useWorkspace();

  const projectName = new Map(projects.map((p) => [p.id, p.name]));
  const open = tickets.filter((t) => t.status !== "done");
  const urgent = open.filter((t) => t.priority === "urgent").length;
  const activeProjects = projects.filter((p) => p.status === "active");

  const assignedTo = (t: Ticket) =>
    assigneesOf(t).some((a) => a.id === user?.id);
  const dueAt = (t: Ticket) =>
    t.deadline ? parseApiDate(t.deadline).getTime() : Number.POSITIVE_INFINITY;

  // Work still to hand in: soonest deadline first, then most urgent.
  const mine = open
    .filter((t) => assignedTo(t) && t.status !== "review")
    .sort(
      (a, b) =>
        dueAt(a) - dueAt(b) ||
        PRIORITY_META[b.priority].level - PRIORITY_META[a.priority].level ||
        parseApiDate(b.updated_at).getTime() -
          parseApiDate(a.updated_at).getTime(),
    );

  const toReview = can(user, "ticket:review")
    ? tickets
        .filter((t) => t.status === "review" && !assignedTo(t))
        .sort(
          (a, b) =>
            parseApiDate(a.submitted_at ?? a.updated_at).getTime() -
            parseApiDate(b.submitted_at ?? b.updated_at).getTime(),
        )
    : [];

  const recent = [...tickets]
    .sort(
      (a, b) =>
        parseApiDate(b.updated_at).getTime() -
        parseApiDate(a.updated_at).getTime(),
    )
    .slice(0, 6);

  const summary = loading
    ? "Loading the workspace…"
    : `${plural(open.length, "open ticket")} across ${plural(activeProjects.length, "active project")}.${
        urgent ? ` ${urgent} marked urgent.` : ""
      }`;

  return (
    <>
      <PageHeader title="Overview" description={summary} />

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="space-y-12">
          <Pipeline tickets={tickets} loading={loading} />

          <div className="grid gap-12 lg:grid-cols-[1.5fr_1fr]">
            <div className="space-y-12">
              {toReview.length > 0 && (
                <Section title={`Waiting for your review (${toReview.length})`}>
                  <div className="divide-y">
                    {toReview.map((ticket) => (
                      <TicketRow
                        key={ticket.id}
                        ticket={ticket}
                        projectName={projectName.get(ticket.project_id)}
                      />
                    ))}
                  </div>
                </Section>
              )}

              <Section
                title="Assigned to you"
                action={
                  <Link href="/tickets" className="text-sm text-muted-foreground hover:text-foreground">
                    All tickets
                  </Link>
                }
              >
                {loading ? (
                  <LoadingRows rows={3} />
                ) : mine.length ? (
                  <div className="divide-y">
                    {mine.map((ticket) => (
                      <TicketRow
                        key={ticket.id}
                        ticket={ticket}
                        projectName={projectName.get(ticket.project_id)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="Nothing assigned to you"
                    description="Tickets assigned to you will be listed here, nearest deadline first."
                  />
                )}
              </Section>

              <Section title="Recently updated">
                {loading ? (
                  <LoadingRows rows={4} />
                ) : recent.length ? (
                  <div className="divide-y">
                    {recent.map((ticket) => (
                      <TicketRow
                        key={ticket.id}
                        ticket={ticket}
                        projectName={projectName.get(ticket.project_id)}
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    title="No tickets yet"
                    description="Tickets will be listed here as the team creates and updates them."
                  />
                )}
              </Section>
            </div>

            <Section
              title="Active projects"
              action={
                <Link href="/projects" className="text-sm text-muted-foreground hover:text-foreground">
                  All projects
                </Link>
              }
            >
              {loading ? (
                <LoadingRows rows={3} />
              ) : activeProjects.length ? (
                <ul className="divide-y">
                  {activeProjects.map((project) => (
                    <li key={project.id}>
                      <Link
                        href={`/projects/${project.id}`}
                        className="group block py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="truncate font-medium group-hover:underline group-hover:decoration-border group-hover:underline-offset-4">
                            {project.name}
                          </span>
                          <Deadline project={project} className="shrink-0" />
                        </div>
                        <ProjectProgress
                          className="mt-2"
                          tickets={tickets.filter((t) => t.project_id === project.id)}
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title="No active projects"
                  description="Active projects and their progress will be listed here."
                />
              )}
            </Section>
          </div>
        </div>
      )}
    </>
  );
}
