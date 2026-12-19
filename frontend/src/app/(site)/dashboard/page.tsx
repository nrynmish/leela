"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import { CategoryDot } from "@/components/calendar/event-dialog";
import { Mascot } from "@/components/common/mascot";
import { PageHeader } from "@/components/common/page-header";
import { ErrorState, LoadingRows } from "@/components/common/states";
import { ProjectIcon } from "@/components/layout/sidebar";
import { Deadline } from "@/components/projects/deadline";
import { ProjectProgress } from "@/components/projects/project-progress";
import { TicketRow } from "@/components/tickets/ticket-row";
import {
  type TeamEvent,
  addDays,
  dayTitle,
  getEvents,
  istDay,
  istStartOf,
  istTime,
  istToday,
} from "@/lib/events";
import { parseApiDate } from "@/lib/format";
import { can } from "@/lib/rbac";
import { PRIORITY_META, assigneesOf } from "@/lib/ticket-meta";
import type { Ticket } from "@/lib/types";
import { useWorkspace } from "@/lib/use-workspace";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

type Tab = "assigned" | "review" | "recent";

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const { projects, tickets, loading, error, reload } = useWorkspace();

  const projectName = new Map(projects.map((p) => [p.id, p.name]));
  const open = tickets.filter((t) => t.status !== "done");
  const activeProjects = projects.filter((p) => p.status === "active");

  const assignedTo = (t: Ticket) => assigneesOf(t).some((a) => a.id === user?.id);
  const dueAt = (t: Ticket) =>
    t.deadline ? parseApiDate(t.deadline).getTime() : Number.POSITIVE_INFINITY;

  // Work still to hand in: soonest deadline first, then most urgent.
  const mine = open
    .filter((t) => assignedTo(t) && t.status !== "review")
    .sort(
      (a, b) =>
        dueAt(a) - dueAt(b) ||
        PRIORITY_META[b.priority].level - PRIORITY_META[a.priority].level ||
        parseApiDate(b.updated_at).getTime() - parseApiDate(a.updated_at).getTime(),
    );

  const reviewer = can(user, "ticket:review");
  const toReview = reviewer
    ? tickets
        .filter((t) => t.status === "review" && !assignedTo(t))
        .sort(
          (a, b) =>
            parseApiDate(a.submitted_at ?? a.updated_at).getTime() -
            parseApiDate(b.submitted_at ?? b.updated_at).getTime(),
        )
    : [];

  const recent = [...tickets]
    .sort((a, b) => parseApiDate(b.updated_at).getTime() - parseApiDate(a.updated_at).getTime())
    .slice(0, 10);

  const [tab, setTab] = useState<Tab>("assigned");
  const tabs: { value: Tab; label: string; count?: number }[] = [
    { value: "assigned", label: "Assigned to me", count: mine.length },
    ...(reviewer ? [{ value: "review" as const, label: "Waiting for review", count: toReview.length }] : []),
    { value: "recent", label: "Recently updated" },
  ];
  const list = tab === "assigned" ? mine : tab === "review" ? toReview : recent;
  const firstName = user?.full_name.split(" ")[0];

  return (
    <>
      <PageHeader
        title="Your work"
        description={firstName ? `Good to see you, ${firstName}.` : undefined}
      />

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : (
        <div className="space-y-8">
          <section aria-labelledby="projects-title">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 id="projects-title" className="text-base font-semibold">Active projects</h2>
              <Link href="/projects" className="text-sm text-primary hover:underline">
                View all projects
              </Link>
            </div>
            {loading ? (
              <LoadingRows rows={1} />
            ) : activeProjects.length ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {activeProjects.slice(0, 4).map((project) => {
                  const projectTickets = tickets.filter((t) => t.project_id === project.id);
                  const myOpen = projectTickets.filter((t) => t.status !== "done" && assignedTo(t)).length;
                  return (
                    <Link
                      key={project.id}
                      href={`/projects/${project.id}`}
                      prefetch={false}
                      className="group flex flex-col gap-3 rounded-[4px] border bg-card p-4 shadow-[0_1px_1px_rgba(9,30,66,.12)] outline-none hover:shadow-[0_4px_8px_rgba(9,30,66,.16)] focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <span className="flex items-center gap-2.5">
                        <ProjectIcon project={project} className="size-8 text-sm" />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold group-hover:text-primary">
                            {project.name}
                          </span>
                          <Deadline project={project} className="text-xs" />
                        </span>
                      </span>
                      <ProjectProgress tickets={projectTickets} />
                      <span className="text-xs text-muted-foreground">
                        {myOpen ? `${myOpen} open for you` : "Nothing open for you"}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No active projects.</p>
            )}
          </section>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <section aria-label="Tickets">
              <div role="tablist" aria-label="Your tickets" className="relative mb-3 flex gap-4 overflow-x-auto overscroll-x-contain border-b">
                {tabs.map((t) => (
                  <button
                    key={t.value}
                    role="tab"
                    type="button"
                    aria-selected={tab === t.value}
                    onClick={() => setTab(t.value)}
                    className={cn(
                      "flex shrink-0 items-center gap-1.5 border-b-2 px-0.5 pb-2 text-sm whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      tab === t.value
                        ? "border-primary font-medium text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t.label}
                    {t.count !== undefined && (
                      <span className="rounded-full bg-muted px-1.5 text-xs text-foreground tabular-nums">{t.count}</span>
                    )}
                  </button>
                ))}
              </div>

              {loading ? (
                <LoadingRows rows={4} />
              ) : list.length ? (
                <div className="divide-y rounded-[4px] border" role="tabpanel">
                  {list.map((ticket) => (
                    <TicketRow key={ticket.id} ticket={ticket} projectName={projectName.get(ticket.project_id)} />
                  ))}
                </div>
              ) : (
                <div role="tabpanel" className="flex flex-col items-center rounded-[4px] border px-6 py-10 text-center">
                  <Mascot mood={tab === "assigned" ? "cheer" : "idle"} className="w-32" />
                  <p className="mt-4 font-medium">
                    {tab === "assigned"
                      ? "Nothing assigned to you"
                      : tab === "review"
                        ? "Nothing waiting for review"
                        : "No tickets yet"}
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    {tab === "assigned"
                      ? "Tickets assigned to you show up here, nearest deadline first."
                      : tab === "review"
                        ? "Work handed in for review shows up here, oldest first."
                        : "Tickets show up here as the team creates and updates them."}
                  </p>
                </div>
              )}
            </section>

            <ComingUp />
          </div>
        </div>
      )}
    </>
  );
}

/** The next two weeks of team events. */
function ComingUp() {
  const [today] = useState(istToday);
  const [events, setEvents] = useState<TeamEvent[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    getEvents(istStartOf(today), istStartOf(addDays(today, 15))).then(
      (list) => !cancelled && setEvents(list),
      () => !cancelled && setEvents([]),
    );
    return () => {
      cancelled = true;
    };
  }, [today]);

  return (
    <section aria-labelledby="coming-up-title">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 id="coming-up-title" className="text-base font-semibold">Coming up</h2>
        <Link href="/calendar" className="text-sm text-primary hover:underline">
          Calendar
        </Link>
      </div>
      {events === null ? (
        <LoadingRows rows={3} />
      ) : events.length === 0 ? (
        <p className="rounded-[4px] border px-4 py-6 text-sm text-muted-foreground">
          Nothing on the calendar for the next two weeks.
        </p>
      ) : (
        <ol className="divide-y rounded-[4px] border">
          {events.slice(0, 6).map((event) => {
            const day = istDay(event.starts_at);
            return (
              <li key={event.id} className="flex gap-3 px-3 py-2.5">
                <span className="flex w-10 shrink-0 flex-col items-center rounded-[3px] border py-0.5 leading-tight">
                  <span className="text-[10px] font-semibold text-signal uppercase">
                    {dayTitle(day).split(" ")[0].slice(0, 3)}
                  </span>
                  <span className="text-base font-semibold tabular-nums">{Number(day.slice(8))}</span>
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <CategoryDot category={event.category} />
                    <span className="truncate">{event.title}</span>
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {event.all_day ? "All day" : `${istTime(event.starts_at)} IST`}
                    {event.location ? `, ${event.location}` : ""}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
