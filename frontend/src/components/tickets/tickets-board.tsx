"use client";

import { useState, useSyncExternalStore } from "react";

import { TICKET_STATUSES, assigneesOf } from "@/lib/ticket-meta";
import type { Ticket, TicketStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

import {
  AssigneeStack,
  DueChip,
  Labels,
  PriorityMark,
  TaskIcon,
  TicketKey,
  UnassignedAvatar,
} from "./ticket-marks";

const DRAG_TYPE = "application/x-leela-ticket";

// Drag and drop needs a mouse or trackpad. On touch screens a drag fights
// with scrolling the board, so status moves happen in the ticket view.
const FINE_POINTER = "(pointer: fine)";
function subscribePointer(onChange: () => void) {
  const query = window.matchMedia(FINE_POINTER);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
function useFinePointer() {
  return useSyncExternalStore(
    subscribePointer,
    () => window.matchMedia(FINE_POINTER).matches,
    () => false,
  );
}

/**
 * Tickets in status columns. With `onStatusChange` (admins only), cards
 * can be dragged between columns; the ticket sheet offers the same move
 * from the keyboard.
 */
export function TicketsBoard({
  tickets,
  onOpen,
  onStatusChange,
}: {
  tickets: Ticket[];
  onOpen: (ticket: Ticket) => void;
  onStatusChange?: (ticket: Ticket, status: TicketStatus) => void;
}) {
  const [dragging, setDragging] = useState<number | null>(null);
  const [over, setOver] = useState<TicketStatus | null>(null);
  const finePointer = useFinePointer();
  const canDrag = Boolean(onStatusChange) && finePointer;

  function drop(status: TicketStatus, e: React.DragEvent) {
    e.preventDefault();
    setOver(null);
    setDragging(null);

    const id = Number(e.dataTransfer.getData(DRAG_TYPE));
    const ticket = tickets.find((t) => t.id === id);

    if (ticket && ticket.status !== status) {
      onStatusChange?.(ticket, status);
    }
  }

  return (
    <div className="relative -mx-4 snap-x snap-mandatory scroll-px-4 overflow-x-auto overscroll-x-contain px-4 pb-2 lg:snap-none sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      <div className="grid min-w-[64rem] grid-cols-5 gap-2 max-lg:min-w-0 max-lg:grid-cols-[repeat(5,min(80vw,17rem))]">
        {TICKET_STATUSES.map((status) => {
          const column = tickets.filter((t) => t.status === status.value);
          const isTarget = over === status.value;

          return (
            <section
              key={status.value}
              aria-label={`${status.label}, ${column.length} tickets`}
              onDragOver={
                canDrag
                  ? (e) => {
                      if (!e.dataTransfer.types.includes(DRAG_TYPE)) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      setOver(status.value);
                    }
                  : undefined
              }
              onDragLeave={
                canDrag
                  ? (e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                        setOver((current) => (current === status.value ? null : current));
                      }
                    }
                  : undefined
              }
              onDrop={canDrag ? (e) => drop(status.value, e) : undefined}
              className={cn(
                "flex min-h-[calc(100dvh-17rem)] snap-start flex-col rounded-[4px] bg-sunken transition-colors",
                isTarget && "bg-accent outline-2 outline-dashed outline-primary/50",
              )}
            >
              <h2 className="flex items-center gap-2 px-3 pt-3 pb-2 text-xs font-semibold text-muted-foreground uppercase">
                {status.label}
                <span className="font-normal tabular-nums">{column.length}</span>
                {status.value === "done" && column.length > 0 && (
                  <span aria-hidden className="ml-auto text-success">&#10003;</span>
                )}
              </h2>

              <div className="flex flex-1 flex-col gap-1.5 px-1.5 pb-1.5">
                {column.map((ticket) => {
                  const people = assigneesOf(ticket);
                  return (
                    <button
                      key={ticket.id}
                      type="button"
                      draggable={canDrag}
                      onDragStart={
                        canDrag
                          ? (e) => {
                              e.dataTransfer.setData(DRAG_TYPE, String(ticket.id));
                              e.dataTransfer.effectAllowed = "move";
                              setDragging(ticket.id);
                            }
                          : undefined
                      }
                      onDragEnd={canDrag ? () => { setDragging(null); setOver(null); } : undefined}
                      onClick={() => onOpen(ticket)}
                      className={cn(
                        "flex flex-col gap-2.5 rounded-[3px] bg-card p-3 text-left shadow-[0_1px_1px_rgba(9,30,66,.25),0_0_1px_rgba(9,30,66,.31)] outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring dark:shadow-[0_0_0_1px_#38414a]",
                        canDrag && "cursor-grab active:cursor-grabbing",
                        dragging === ticket.id && "opacity-40",
                      )}
                    >
                      <span className="text-sm leading-snug">{ticket.title}</span>
                      <Labels labels={ticket.labels} />
                      {ticket.deadline && (
                        <span className="flex">
                          <DueChip ticket={ticket} />
                        </span>
                      )}
                      <span className="flex items-center gap-1.5">
                        <TaskIcon />
                        <TicketKey ticket={ticket} />
                        <span className="ml-auto flex items-center gap-1.5">
                          <PriorityMark priority={ticket.priority} />
                          {people.length ? (
                            <AssigneeStack assignees={people} max={2} />
                          ) : (
                            <UnassignedAvatar />
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
