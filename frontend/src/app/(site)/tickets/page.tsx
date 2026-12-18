"use client";

import { Suspense, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";

import { OptionSelect } from "@/components/common/form-field";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState, LoadingRows } from "@/components/common/states";
import { CreateTicketDialog } from "@/components/tickets/create-ticket-dialog";
import { TicketSheet } from "@/components/tickets/ticket-sheet";
import { TicketsBoard } from "@/components/tickets/tickets-board";
import { TicketsTable } from "@/components/tickets/tickets-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

  const [query, setQuery] = useState("");
  const [projectFilter, setProjectFilter] = useState(ALL);
  const [view, setView] = useState<"board" | "table">("board");
  const [creating, setCreating] = useState(false);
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
      const people = assigneesOf(ticket);

      if (projectFilter === MINE && !people.some((p) => p.id === user?.id)) return false;
      if (projectFilter !== ALL && projectFilter !== MINE && ticket.project_id !== Number(projectFilter)) {
        return false;
      }
      if (!q) return true;

      return (
        ticket.title.toLowerCase().includes(q) ||
        ticket.key.toLowerCase().includes(q) ||
        ticket.summary.toLowerCase().includes(q) ||
        ticket.labels.some((label) => label.toLowerCase().includes(q)) ||
        people.some((p) => p.name.toLowerCase().includes(q))
      );
    });
  }, [tickets, query, projectFilter, user?.id]);

  const scopeOptions = [
    { value: ALL, label: "All projects" },
    { value: MINE, label: "Assigned to me" },
    ...projects.map((p) => ({ value: String(p.id), label: p.name })),
  ];

  return (
    <>
      <PageHeader
        title="Tickets"
        description="Everything the team is building, fixing and testing."
        actions={
          can(user, "ticket:create") && (
            <Button onClick={() => setCreating(true)} disabled={loading || projects.length === 0}>
              <Plus />
              New ticket
            </Button>
          )
        }
      />

      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, key, label or person"
            aria-label="Search tickets"
            className="pl-9"
          />
        </div>
        <div className="md:w-56">
          <OptionSelect value={projectFilter} onChange={setProjectFilter} options={scopeOptions} />
        </div>
        <Tabs
          value={view}
          onValueChange={(v) => setView(v as "board" | "table")}
          className="md:ml-auto"
        >
          <TabsList aria-label="Layout">
            <TabsTrigger value="board">Board</TabsTrigger>
            <TabsTrigger value="table">Table</TabsTrigger>
          </TabsList>
        </Tabs>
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
              ? "Try another search term or project."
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
        open={creating}
        onOpenChange={setCreating}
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
