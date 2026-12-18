"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, List, Plus } from "lucide-react";

import { CategoryDot, EventDialog, whenText } from "@/components/calendar/event-dialog";
import { OptionSelect } from "@/components/common/form-field";
import { PageHeader } from "@/components/common/page-header";
import { EmptyState, ErrorState } from "@/components/common/states";
import { StatusLozenge, TaskIcon } from "@/components/tickets/ticket-marks";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { messageFrom } from "@/lib/api";
import {
  CATEGORIES,
  CATEGORY_META,
  type CalendarCategory,
  type TeamEvent,
  addDays,
  addMonths,
  dayTitle,
  daysCovered,
  getEvents,
  istStartOf,
  istTime,
  istToday,
  monthGrid,
  monthTitle,
} from "@/lib/events";
import { formatIstDateTime } from "@/lib/ist";
import { can } from "@/lib/rbac";
import { getTickets } from "@/lib/tickets";
import type { Ticket } from "@/lib/types";
import { getUsers } from "@/lib/users";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";
import type { User } from "@/types/auth";

/** One thing on the calendar: a team event or a ticket deadline. */
type Item = {
  key: string;
  category: CalendarCategory;
  title: string;
  startsAt: string;
  endsAt: string | null;
  allDay: boolean;
  event?: TeamEvent;
  ticket?: Ticket;
};

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const SHOWN_PER_DAY = 3;

type DialogMode =
  | { kind: "view"; event: TeamEvent }
  | { kind: "create"; day: string }
  | null;

export default function CalendarPage() {
  const user = useAuthStore((state) => state.user);
  const canCreate = can(user, "event:create");

  const [today] = useState(istToday);
  const [month, setMonth] = useState(() => today.slice(0, 8) + "01");
  // Phones start on the list: a month grid is too cramped to read there.
  const [view, setView] = useState<"month" | "list">(() =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches ? "list" : "month",
  );
  const [hidden, setHidden] = useState<CalendarCategory[]>([]);
  const [sortBy, setSortBy] = useState<"date" | "category">("date");

  const grid = useMemo(() => monthGrid(month), [month]);
  const rangeKey = `${grid[0]}/${grid[41]}`;

  const [events, setEvents] = useState<TeamEvent[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  const [dialog, setDialog] = useState<DialogMode>(null);
  const [openDay, setOpenDay] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getEvents(istStartOf(grid[0]), istStartOf(addDays(grid[41], 1))).then(
      (list) => {
        if (cancelled) return;
        setEvents(list);
        setLoadedKey(rangeKey);
        setError(null);
      },
      (err) => {
        if (cancelled) return;
        setError(messageFrom(err, "Couldn't load the calendar."));
        setLoadedKey(rangeKey);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [grid, rangeKey, retry]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getTickets(), getUsers()]).then(
      ([ticketList, userList]) => {
        if (cancelled) return;
        setTickets(ticketList);
        setUsers(userList);
      },
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, []);

  const loading = loadedKey !== rangeKey;

  const allItems = useMemo<Item[]>(() => {
    const fromEvents: Item[] = events.map((event) => ({
      key: `e${event.id}`,
      category: event.category,
      title: event.title,
      startsAt: event.starts_at,
      endsAt: event.ends_at,
      allDay: event.all_day,
      event,
    }));
    const fromTickets: Item[] = tickets
      .filter((t) => t.deadline && t.status !== "done")
      .map((ticket) => ({
        key: `t${ticket.id}`,
        category: "deadline" as const,
        title: `${ticket.key} ${ticket.title}`,
        startsAt: ticket.deadline!,
        endsAt: null,
        allDay: false,
        ticket,
      }));
    return [...fromEvents, ...fromTickets].sort(
      (a, b) =>
        Number(b.allDay) - Number(a.allDay) || a.startsAt.localeCompare(b.startsAt),
    );
  }, [events, tickets]);

  // Counts per category within the month on screen, before filtering.
  const counts = useMemo(() => {
    const inGrid = new Set(grid);
    const result = new Map<CalendarCategory, number>();
    for (const item of allItems) {
      if (daysCovered(item.startsAt, item.endsAt).some((d) => inGrid.has(d))) {
        result.set(item.category, (result.get(item.category) ?? 0) + 1);
      }
    }
    return result;
  }, [allItems, grid]);

  const items = useMemo(
    () => allItems.filter((item) => !hidden.includes(item.category)),
    [allItems, hidden],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const item of items) {
      for (const day of daysCovered(item.startsAt, item.endsAt)) {
        const list = map.get(day) ?? [];
        list.push(item);
        map.set(day, list);
      }
    }
    return map;
  }, [items]);

  function toggleCategory(category: CalendarCategory) {
    setHidden((current) =>
      current.includes(category) ? current.filter((c) => c !== category) : [...current, category],
    );
  }

  function openItem(item: Item) {
    if (item.event) setDialog({ kind: "view", event: item.event });
  }

  const shownCategories = CATEGORIES.filter((c) => c.value !== "deadline" || tickets.length > 0);

  return (
    <>
      <PageHeader
        breadcrumbs={[{ label: "UGV-DTU", href: "/dashboard" }, { label: "Calendar" }]}
        title="Calendar"
        description={
          canCreate
            ? "Team events and ticket deadlines, in IST. Pick a day to add an event."
            : "Team events and ticket deadlines, in IST."
        }
        actions={
          canCreate && (
            <Button onClick={() => setDialog({ kind: "create", day: today })}>
              <Plus />
              Add event
            </Button>
          )
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Button variant="secondary" onClick={() => setMonth(today.slice(0, 8) + "01")}>
          Today
        </Button>
        <div className="flex">
          <Button variant="ghost" size="icon-sm" aria-label="Previous month" onClick={() => setMonth((m) => addMonths(m, -1))}>
            <ChevronLeft />
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Next month" onClick={() => setMonth((m) => addMonths(m, 1))}>
            <ChevronRight />
          </Button>
        </div>
        <h2 className="text-lg font-semibold" aria-live="polite">{monthTitle(month)}</h2>

        <div className="ml-auto flex items-center gap-2">
          {view === "list" && (
            <div className="w-44">
              <OptionSelect
                aria-label="Sort by"
                value={sortBy}
                onChange={(v) => setSortBy(v as "date" | "category")}
                options={[
                  { value: "date", label: "Sort by date" },
                  { value: "category", label: "Sort by category" },
                ]}
              />
            </div>
          )}
          <div role="group" aria-label="Layout" className="inline-flex rounded-[3px] border border-input p-0.5">
            {(
              [
                { value: "month", label: "Month", Icon: CalendarDays },
                { value: "list", label: "List", Icon: List },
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
      </div>

      <div role="group" aria-label="Show categories" className="mb-4 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-pressed={hidden.length === 0}
          onClick={() => setHidden([])}
          className={cn(
            "h-7 rounded-[3px] border px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
            hidden.length === 0 ? "border-primary bg-accent font-medium text-accent-foreground" : "border-input hover:bg-muted",
          )}
        >
          All
        </button>
        {shownCategories.map((c) => {
          const on = !hidden.includes(c.value);
          return (
            <button
              key={c.value}
              type="button"
              aria-pressed={on}
              onClick={() => toggleCategory(c.value)}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-[3px] border px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
                on ? "border-input bg-card" : "border-dashed border-input text-muted-foreground line-through decoration-muted-foreground/50 hover:bg-muted",
              )}
            >
              <CategoryDot category={c.value} className={on ? "" : "opacity-40"} />
              {c.label}
              <span className="text-xs text-muted-foreground tabular-nums">{counts.get(c.value) ?? 0}</span>
            </button>
          );
        })}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setRetry((n) => n + 1)} />
      ) : view === "month" ? (
        <div className={cn("overflow-x-auto", loading && "opacity-60")} aria-busy={loading}>
          <div className="min-w-[52rem] overflow-hidden rounded-[4px] border">
            <div className="grid grid-cols-7 border-b bg-sunken">
              {WEEKDAYS.map((d) => (
                <div key={d} className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {grid.map((day, i) => {
                const list = byDay.get(day) ?? [];
                const inMonth = day.slice(0, 7) === month.slice(0, 7);
                const isToday = day === today;
                const extra = list.length - SHOWN_PER_DAY;
                return (
                  <div
                    key={day}
                    className={cn(
                      "group relative flex min-h-28 flex-col gap-0.5 border-b p-1 pb-1.5",
                      i % 7 !== 6 && "border-r",
                      i >= 35 && "border-b-0",
                      !inMonth && "bg-sunken/60",
                    )}
                  >
                    <div className="flex items-center justify-between px-0.5">
                      <span
                        className={cn(
                          "inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums",
                          isToday ? "bg-primary font-semibold text-primary-foreground" : inMonth ? "font-medium" : "text-muted-foreground",
                        )}
                      >
                        {Number(day.slice(8))}
                      </span>
                      {canCreate && (
                        <button
                          type="button"
                          onClick={() => setDialog({ kind: "create", day })}
                          aria-label={`Add event on ${dayTitle(day)}`}
                          className="inline-flex size-6 items-center justify-center rounded-[3px] text-muted-foreground opacity-0 outline-none group-hover:opacity-100 hover:bg-muted focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      )}
                    </div>
                    {list.slice(0, SHOWN_PER_DAY).map((item) => (
                      <CalendarChip key={item.key} item={item} onOpen={openItem} />
                    ))}
                    {extra > 0 && (
                      <button
                        type="button"
                        onClick={() => setOpenDay(day)}
                        className="rounded-[3px] px-1.5 py-0.5 text-left text-xs font-medium text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {extra} more
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <AgendaList
          items={items.filter((item) => daysCovered(item.startsAt, item.endsAt).some((d) => d.slice(0, 7) === month.slice(0, 7)))}
          month={month}
          sortBy={sortBy}
          loading={loading}
          onOpen={openItem}
        />
      )}

      <Dialog open={openDay !== null} onOpenChange={(open) => !open && setOpenDay(null)}>
        <DialogContent className="sm:max-w-md">
          {openDay && (
            <>
              <DialogTitle className="text-lg font-semibold">{dayTitle(openDay)}</DialogTitle>
              <DialogDescription className="sr-only">Everything on this day.</DialogDescription>
              <ul className="space-y-1">
                {(byDay.get(openDay) ?? []).map((item) => (
                  <li key={item.key}>
                    <CalendarChip
                      item={item}
                      onOpen={(it) => {
                        setOpenDay(null);
                        openItem(it);
                      }}
                      roomy
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </DialogContent>
      </Dialog>

      <EventDialog
        mode={dialog}
        users={users}
        currentUser={user}
        onClose={() => setDialog(null)}
        onSaved={(saved) =>
          setEvents((current) =>
            current.some((e) => e.id === saved.id)
              ? current.map((e) => (e.id === saved.id ? saved : e))
              : [...current, saved],
          )
        }
        onDeleted={(id) => setEvents((current) => current.filter((e) => e.id !== id))}
      />
    </>
  );
}

/** An item in a day cell. All-day and multi-day events are filled bars. */
function CalendarChip({ item, onOpen, roomy = false }: { item: Item; onOpen: (item: Item) => void; roomy?: boolean }) {
  const color = CATEGORY_META[item.category].color;
  const filled = item.allDay;
  const label = (
    <>
      {!filled && (
        <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: color }} />
      )}
      {!item.allDay && <span className="shrink-0 tabular-nums opacity-80">{istTime(item.startsAt)}</span>}
      <span className="truncate">{item.title}</span>
    </>
  );
  const className = cn(
    "flex w-full min-w-0 items-center gap-1.5 rounded-[3px] px-1.5 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring",
    roomy ? "py-1.5 text-sm" : "py-0.5",
    filled ? "font-medium text-white hover:brightness-110" : "hover:bg-muted",
  );
  const style = filled ? { background: color } : undefined;

  if (item.ticket) {
    return (
      <Link
        href={`/tickets?ticket=${item.ticket.id}`}
        className={className}
        style={style}
        title={`${item.title}, due ${formatIstDateTime(item.startsAt)}`}
      >
        {label}
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => onOpen(item)} className={className} style={style} title={item.title}>
      {label}
    </button>
  );
}

function AgendaList({
  items,
  month,
  sortBy,
  loading,
  onOpen,
}: {
  items: Item[];
  month: string;
  sortBy: "date" | "category";
  loading: boolean;
  onOpen: (item: Item) => void;
}) {
  const groups = useMemo(() => {
    const map = new Map<string, Item[]>();
    for (const item of items) {
      const key =
        sortBy === "category"
          ? item.category
          : daysCovered(item.startsAt, item.endsAt).find((d) => d.slice(0, 7) === month.slice(0, 7)) ?? item.startsAt.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    const entries = [...map];
    if (sortBy === "category") {
      const order = CATEGORIES.map((c) => c.value as string);
      entries.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
    } else {
      entries.sort((a, b) => a[0].localeCompare(b[0]));
    }
    return entries;
  }, [items, month, sortBy]);

  if (!loading && items.length === 0) {
    return <EmptyState title="Nothing this month" description="No events or deadlines match the categories you're showing." />;
  }

  return (
    <div className={cn("overflow-hidden rounded-[4px] border", loading && "opacity-60")} aria-busy={loading}>
      {groups.map(([key, list]) => (
        <section key={key} aria-label={sortBy === "category" ? CATEGORY_META[key as CalendarCategory].label : dayTitle(key)}>
          <h3 className="flex items-center gap-2 border-b bg-sunken px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">
            {sortBy === "category" && <CategoryDot category={key as CalendarCategory} />}
            {sortBy === "category" ? CATEGORY_META[key as CalendarCategory].label : dayTitle(key)}
            <span className="font-normal">{list.length}</span>
          </h3>
          <ul>
            {list.map((item) => (
              <li key={item.key} className="border-b last:border-b-0">
                <AgendaRow item={item} onOpen={onOpen} showDate={sortBy === "category"} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function AgendaRow({ item, onOpen, showDate }: { item: Item; onOpen: (item: Item) => void; showDate: boolean }) {
  const content = (
    <>
      <span className="w-40 shrink-0 text-sm text-muted-foreground tabular-nums">
        {showDate
          ? item.event
            ? whenText(item.event).replace(/,? all day$/, "")
            : formatIstDateTime(item.startsAt)
          : item.allDay
            ? "All day"
            : `${istTime(item.startsAt)}${item.endsAt ? `–${istTime(item.endsAt)}` : ""}`}
      </span>
      <span className="flex min-w-0 flex-1 items-center gap-2">
        {item.ticket ? <TaskIcon /> : <CategoryDot category={item.category} />}
        <span className="truncate text-sm font-medium">{item.title}</span>
      </span>
      <span className="hidden shrink-0 items-center gap-3 text-sm text-muted-foreground sm:flex">
        {item.event?.location && <span className="max-w-48 truncate">{item.event.location}</span>}
        {item.ticket ? (
          <StatusLozenge status={item.ticket.status} />
        ) : (
          <span className="text-xs">{CATEGORY_META[item.category].label}</span>
        )}
      </span>
    </>
  );
  const className = "flex w-full items-center gap-4 px-4 py-2.5 text-left outline-none hover:bg-muted/60 focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset";

  if (item.ticket) {
    return (
      <Link href={`/tickets?ticket=${item.ticket.id}`} className={className}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" onClick={() => onOpen(item)} className={className}>
      {content}
    </button>
  );
}
