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
import type { Ticket } from "@/lib/types";

import { AssigneeStack, PriorityMark, StatusLabel, TicketDeadline } from "./ticket-marks";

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
    <div className="overflow-x-auto rounded-lg border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-24">Key</TableHead>
            <TableHead>Title</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Priority</TableHead>
            <TableHead>Assignees</TableHead>
            <TableHead>Deadline</TableHead>
            <TableHead>Project</TableHead>
            <TableHead className="text-right">Updated</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.map((ticket) => (
            <TableRow
              key={ticket.id}
              className="cursor-pointer"
              onClick={() => onOpen(ticket)}
            >
              <TableCell className="text-muted-foreground tabular-nums">
                {ticket.key}
              </TableCell>
              <TableCell className="max-w-80">
                {/* A real button keeps rows reachable by keyboard. */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(ticket);
                  }}
                  className="block w-full truncate text-left font-medium outline-none hover:underline hover:decoration-border hover:underline-offset-4 focus-visible:underline"
                >
                  {ticket.title}
                </button>
              </TableCell>
              <TableCell><StatusLabel status={ticket.status} /></TableCell>
              <TableCell><PriorityMark priority={ticket.priority} showLabel /></TableCell>
              <TableCell>
                {ticket.assignees.length > 1 ? (
                  <AssigneeStack assignees={ticket.assignees} />
                ) : ticket.assignee ? (
                  <span className="inline-flex items-center gap-2">
                    <UserAvatar name={ticket.assignee.name} size="sm" />
                    {ticket.assignee.name}
                  </span>
                ) : (
                  <span className="text-muted-foreground">Unassigned</span>
                )}
              </TableCell>
              <TableCell>
                {ticket.deadline ? (
                  <TicketDeadline ticket={ticket} />
                ) : (
                  <span className="text-xs text-muted-foreground">None</span>
                )}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {projectName.get(ticket.project_id) ?? "Unknown"}
              </TableCell>
              <TableCell className="text-right text-muted-foreground">
                {timeAgo(ticket.updated_at)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
