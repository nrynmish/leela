import { UserAvatar } from "@/components/common/user-avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { timeAgo } from "@/lib/format";
import { formatIstDateTime } from "@/lib/ist";
import { assigneesOf } from "@/lib/ticket-meta";
import type { Ticket } from "@/lib/types";

import {
  AssigneeStack,
  DueChip,
  PriorityMark,
  StatusLozenge,
  TaskIcon,
  TicketKey,
  UnassignedAvatar,
} from "./ticket-marks";

/** Ticket list in rows, like an issue navigator. */
export function TicketsTable({
  tickets,
  projectName,
  onOpen,
}: {
  tickets: Ticket[];
  projectName: Map<number, string>;
  onOpen: (ticket: Ticket) => void;
}) {
  return (
    <div className="relative overflow-x-auto overscroll-x-contain rounded-[4px] border">
      <Table className="text-sm">
        <TableHeader>
          <TableRow className="bg-sunken hover:bg-sunken">
            <TableHead className="w-8 pl-3"><span className="sr-only">Type</span></TableHead>
            <TableHead className="w-24 font-semibold">Key</TableHead>
            <TableHead className="font-semibold">Summary</TableHead>
            <TableHead className="font-semibold">Status</TableHead>
            <TableHead className="font-semibold">Assignee</TableHead>
            <TableHead className="w-16 font-semibold">Priority</TableHead>
            <TableHead className="font-semibold">Due</TableHead>
            <TableHead className="font-semibold">Project</TableHead>
            <TableHead className="pr-3 text-right font-semibold">Updated</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.map((ticket) => {
            const people = assigneesOf(ticket);
            return (
              <TableRow
                key={ticket.id}
                className="cursor-pointer"
                onClick={() => onOpen(ticket)}
              >
                <TableCell className="pl-3"><TaskIcon /></TableCell>
                <TableCell><TicketKey ticket={ticket} className="text-sm text-primary" /></TableCell>
                <TableCell className="max-w-96">
                  {/* A real button keeps rows reachable by keyboard. */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(ticket);
                    }}
                    className="block w-full truncate text-left outline-none hover:text-primary hover:underline focus-visible:underline"
                  >
                    {ticket.title}
                  </button>
                </TableCell>
                <TableCell><StatusLozenge status={ticket.status} /></TableCell>
                <TableCell>
                  {people.length > 1 ? (
                    <AssigneeStack assignees={people} />
                  ) : people.length === 1 ? (
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <UserAvatar name={people[0].name} userId={people[0].id} size="sm" />
                      {people[0].name}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-muted-foreground">
                      <UnassignedAvatar />
                      Unassigned
                    </span>
                  )}
                </TableCell>
                <TableCell><PriorityMark priority={ticket.priority} /></TableCell>
                <TableCell title={ticket.deadline ? formatIstDateTime(ticket.deadline) : undefined}>
                  {ticket.deadline ? <DueChip ticket={ticket} /> : <span className="text-muted-foreground">None</span>}
                </TableCell>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {projectName.get(ticket.project_id) ?? "Unknown"}
                </TableCell>
                <TableCell className="pr-3 text-right whitespace-nowrap text-muted-foreground">
                  {timeAgo(ticket.updated_at)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
