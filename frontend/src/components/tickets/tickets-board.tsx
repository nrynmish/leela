"use client";

import { useState } from "react";

import { timeAgo } from "@/lib/format";
import { TICKET_STATUSES, assigneesOf } from "@/lib/ticket-meta";
import type { Ticket, TicketStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

import {
  AssigneeStack,
  Labels,
  PriorityMark,
  TicketDeadline,
} from "./ticket-marks";

const DRAG_TYPE = "application/x-leela-ticket";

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
  const canDrag = Boolean(onStatusChange);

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
    <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      {canDrag && (
        <p className="mb-3 text-xs text-muted-foreground">
          Drag a card to another column to change its status.
        </p>
      )}
      <div className="grid min-w-[64rem] grid-cols-5 gap-3">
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
                "flex flex-col rounded-lg bg-muted/60 transition-shadow",
                isTarget && "ring-2 ring-primary/60",
              )}
            >
              <span className={cn("h-0.5 rounded-t-lg", status.color)} />
              <h2 className="flex items-center justify-between px-3 pt-2.5 pb-2 text-sm font-medium">
                {status.label}
                <span className="text-xs font-normal text-muted-foreground tabular-nums">
                  {column.length}
                </span>
              </h2>

              <div className="flex min-h-16 flex-1 flex-col gap-2 px-2 pb-2">
                {column.map((ticket) => (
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
                      "flex flex-col gap-2.5 rounded-md border bg-card p-3 text-left shadow-xs transition-colors outline-none hover:border-foreground/25 focus-visible:ring-2 focus-visible:ring-ring",
                      canDrag && "cursor-grab active:cursor-grabbing",
                      dragging === ticket.id && "opacity-50",
                    )}
                  >
                    <span className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {ticket.key}
                      </span>
                      <PriorityMark priority={ticket.priority} />
                    </span>
                    <span className="text-sm leading-snug font-medium">
                      {ticket.title}
                    </span>
                    <Labels labels={ticket.labels} />
                    <TicketDeadline ticket={ticket} />
                    <span className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{timeAgo(ticket.updated_at)}</span>
                      {assigneesOf(ticket).length ? (
                        <AssigneeStack assignees={assigneesOf(ticket)} />
                      ) : (
                        <span>Unassigned</span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
