"use client";

import { Suspense, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Kanban, List, Search } from "lucide-react";

import { OptionSelect } from "@/components/common/form-field";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/states";
import { CreateTicketDialog } from "@/components/tickets/create-ticket-dialog";
import { TicketSheet } from "@/components/tickets/ticket-sheet";
import { TicketsBoard } from "@/components/tickets/tickets-board";
import { TicketsTable } from "@/components/tickets/tickets-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/common/user-avatar";
import { cn } from "@/lib/utils";
import { messageFrom } from "@/lib/api";
import { can } from "@/lib/rbac";
import { updateTicket } from "@/lib/tickets";
import type { Ticket, TicketStatus } from "@/lib/types";
import { useWorkspace } from "@/lib/use-workspace";
import { useAuthStore } from "@/store/auth-store";
import { assigneesOf } from "@/lib/ticket-meta";

const ALL = "all";
const MINE = "mine";

export default function TicketsPage() {
  return (
    <Suspense fallback={<LoadingRows rows={5} />}>
      <TicketsView />
    </Suspense>
  );
}

function TicketsView() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const user = useAuthStore((state) => state.user);
  const { projects, tickets, users, loading, error, reload, setTickets } =
    useWorkspace();

  const [query, setQuery] = useState(() => searchParams.get("q") ?? "");
  const [projectFilter, setProjectFilter] = useState(ALL);
  const [people, setPeople] = useState<number[]>([]);
  const [view, setView] = useState<"board" | "table">("board");
  // The top bar's Create button lands here with ?create=1.
  const [creating, setCreating] = useState(() => searchParams.get("create") === "1");

  // A new search from the top bar replaces the current one.
  const urlQuery = searchParams.get("q");
  const [lastUrlQuery, setLastUrlQuery] = useState(urlQuery);
  if (urlQuery !== lastUrlQuery) {
    setLastUrlQuery(urlQuery);
    setQuery(urlQuery ?? "");
  }
  const wantsCreate = searchParams.get("create") === "1";
  const [lastWantsCreate, setLastWantsCreate] = useState(wantsCreate);
  if (wantsCreate !== lastWantsCreate) {
    setLastWantsCreate(wantsCreate);
    if (wantsCreate) setCreating(true);
  }
  const [moveError, setMoveError] = useState<string | null>(null);

  async function moveTicket(ticket: Ticket, status: TicketStatus) {
    setMoveError(null);
    // Show the move at once; put the card back if the API refuses.
    setTickets((current) =>
      current.map((t) => (t.id === ticket.id ? { ...t, status } : t)),
    );
    try {
      const saved = await updateTicket(ticket.id, { status });
      setTickets((current) => current.map((t) => (t.id === saved.id ? saved : t)));
    } catch (err) {
      setTickets((current) => current.map((t) => (t.id === ticket.id ? ticket : t)));
      setMoveError(messageFrom(err, `${ticket.key} couldn't be moved. Try again.`));
    }
  }

  // The open ticket lives in the URL so it can be linked to.
  const openId = Number(searchParams.get("ticket")) || null;
  const openTicket = tickets.find((t) => t.id === openId) ?? null;

  function openTicketSheet(ticket: Ticket | null) {
    router.replace(ticket ? `${pathname}?ticket=${ticket.id}` : pathname, {
      scroll: false,
    });
  }

  const projectName = useMemo(
    () => new Map(projects.map((p) => [p.id, p.name])),
    [projects],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    return tickets.filter((ticket) => {
      const assigned = assigneesOf(ticket);

      if (projectFilter === MINE && !assigned.some((p) => p.id === user?.id)) return false;
      if (people.length && !assigned.some((p) => people.includes(p.id))) return false;
      if (projectFilter !== ALL && projectFilter !== MINE && ticket.project_id !== Number(projectFilter)) {
        return false;
      }
      if (!q) return true;

      return (
        ticket.title.toLowerCase().includes(q) ||
        ticket.key.toLowerCase().includes(q) ||
        ticket.summary.toLowerCase().includes(q) ||
        ticket.labels.some((label) => label.toLowerCase().includes(q)) ||
        assigned.some((p) => p.name.toLowerCase().includes(q))
      );
    });
  }, [tickets, query, projectFilter, people, user?.id]);

  // Everyone with work on the board, for the avatar filter.
  const boardPeople = useMemo(() => {
    const seen = new Map<number, string>();
    for (const ticket of tickets) {
      for (const person of assigneesOf(ticket)) seen.set(person.id, person.name);
    }
    return [...seen].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [tickets]);

  function togglePerson(id: number) {
    setPeople((current) =>
      current.includes(id) ? current.filter((p) => p !== id) : [...current, id],
    );
  }

  const filtersOn = Boolean(query || people.length || projectFilter !== ALL);

  const scopeOptions = [
    { value: ALL, label: "All projects" },
    { value: MINE, label: "Assigned to me" },
    ...projects.map((p) => ({ value: String(p.id), label: p.name })),
  ];

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "UGV-DTU", href: "/dashboard" }, { label: "Tickets" }]}
        title={view === "board" ? "Board" : "All tickets"}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-56">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search this board"
            aria-label="Search tickets"
            className="pl-8"
          />
        </div>

        {boardPeople.length > 0 && (
          <div role="group" aria-label="Filter by assignee" className="flex items-center -space-x-1 px-1">
            {boardPeople.slice(0, 8).map((person) => {
              const on = people.includes(person.id);
              return (
                <button
                  key={person.id}
                  type="button"
                  aria-pressed={on}
                  title={person.name}
                  onClick={() => togglePerson(person.id)}
                  className={cn(
                    "rounded-full ring-2 transition-transform outline-none hover:z-10 hover:-translate-y-0.5 focus-visible:z-10 focus-visible:ring-ring",
                    on ? "z-10 ring-primary" : "ring-background",
                  )}
                >
                  <UserAvatar name={person.name} />
                  <span className="sr-only">{person.name}</span>
                </button>
              );
            })}
            {boardPeople.length > 8 && (
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-muted text-xs font-medium ring-2 ring-background">
                +{boardPeople.length - 8}
              </span>
            )}
          </div>
        )}

        <div className="w-full sm:w-52">
          <OptionSelect
            value={projectFilter}
            onChange={setProjectFilter}
            options={scopeOptions}
            aria-label="Project"
          />
        </div>

        {filtersOn && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery("");
              setPeople([]);
              setProjectFilter(ALL);
            }}
          >
            Clear filters
          </Button>
        )}

        <div
          role="group"
          aria-label="Layout"
          className="ml-auto inline-flex rounded-[3px] border border-input p-0.5"
        >
          {(
            [
              { value: "board", label: "Board", Icon: Kanban },
              { value: "table", label: "List", Icon: List },
            ] as const
          ).map(({ value, label, Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === value}
              onClick={() => setView(value)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-[2px] px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
                view === value ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading ? (
        <LoadingRows rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={tickets.length ? "No tickets match" : "No tickets yet"}
          description={
            tickets.length
              ? "Try another search term, person or project."
              : can(user, "ticket:create")
                ? projects.length
                  ? "Create the first ticket to start tracking work."
                  : "Create a project first; every ticket belongs to one."
                : "Tickets created by heads and admins will be listed here."
          }
        />
      ) : view === "board" ? (
        <>
          {moveError && (
            <p role="alert" className="mb-3 text-sm text-destructive">{moveError}</p>
          )}
          <TicketsBoard
            tickets={filtered}
            onOpen={openTicketSheet}
            onStatusChange={can(user, "ticket:status") ? moveTicket : undefined}
          />
        </>
      ) : (
        <TicketsTable tickets={filtered} projectName={projectName} onOpen={openTicketSheet} />
      )}

      <CreateTicketDialog
        // Wait for projects, so the form can pick a default project.
        open={creating && !loading}
        onOpenChange={(open) => {
          setCreating(open);
          if (!open && wantsCreate) router.replace(pathname, { scroll: false });
        }}
        projects={projects}
        users={users}
        currentUser={user}
        defaultProjectId={
          projectFilter !== ALL && projectFilter !== MINE ? Number(projectFilter) : undefined
        }
        onCreated={(created) => setTickets((current) => [...created, ...current])}
      />

      <TicketSheet
        ticket={openTicket}
        projects={projects}
        users={users}
        onOpenChange={(open) => !open && openTicketSheet(null)}
        onSaved={(saved) =>
          setTickets((current) => current.map((t) => (t.id === saved.id ? saved : t)))
        }
        onDeleted={(id) => setTickets((current) => current.filter((t) => t.id !== id))}
      />
    </>
  );
}
