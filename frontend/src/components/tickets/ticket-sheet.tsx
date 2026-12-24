"use client";

import { useState } from "react";
import { ExternalLink, Loader2, Pencil, Trash2, X } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { DateTimeInput } from "@/components/common/date-time-input";
import { Field, FormError, OptionSelect } from "@/components/common/form-field";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { messageFrom } from "@/lib/api";
import { parseApiDate, timeAgo } from "@/lib/format";
import { formatIstDateTime, toApiIstTimestamp, toIstDateTimeLocal } from "@/lib/ist";
import { can } from "@/lib/rbac";
import { assigneesOf, parseLabels } from "@/lib/ticket-meta";
import {
  deleteTicket,
  reviewTicket,
  submitTicketForReview,
  updateTicket,
  updateTicketDeadline,
} from "@/lib/tickets";
import type {
  Priority,
  Project,
  Ticket,
  TicketStatus,
  TicketUpdate,
} from "@/lib/types";
import { useAuthStore } from "@/store/auth-store";
import type { User } from "@/types/auth";

import {
  Labels,
  PriorityMark,
  StatusLozenge,
  TaskIcon,
  TicketDeadline,
  UnassignedAvatar,
} from "./ticket-marks";
import {
  UNASSIGNED,
  assigneeOptions,
  priorityOptions,
  projectOptions,
  statusOptions,
} from "./ticket-options";

type Props = {
  ticket: Ticket | null;
  projects: Project[];
  users: User[];
  onOpenChange: (open: boolean) => void;
  onSaved: (ticket: Ticket) => void;
  onDeleted: (ticketId: number) => void;
};

export function TicketSheet(props: Props) {
  const { ticket, onOpenChange } = props;

  return (
    <Dialog open={ticket !== null} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-sm:inset-0 max-sm:max-h-dvh max-sm:max-w-none max-sm:translate-x-0 max-sm:rounded-none max-sm:ring-0 sm:top-[4dvh] sm:max-h-[92dvh] translate-y-0 gap-0 p-0 sm:max-w-5xl">
        {ticket && <TicketPanel key={ticket.id} {...props} ticket={ticket} />}
      </DialogContent>
    </Dialog>
  );
}

function assigneeIdsOf(ticket: Ticket): number[] {
  return assigneesOf(ticket).map((a) => a.id);
}

function formatDate(value: string) {
  return parseApiDate(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function TicketPanel({
  ticket,
  projects,
  users,
  onOpenChange,
  onSaved,
  onDeleted,
}: Props & { ticket: Ticket }) {
  const user = useAuthStore((state) => state.user);
  const project = projects.find((p) => p.id === ticket.project_id);
  const creator = users.find((u) => u.id === ticket.created_by);

  const canEdit = can(user, "ticket:edit", ticket);
  const canDelete = can(user, "ticket:delete", ticket);

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b bg-popover px-4 py-2.5 text-sm text-muted-foreground sm:px-6">
        <span className="min-w-0 truncate">{project?.name ?? "Unknown project"}</span>
        <span aria-hidden>/</span>
        <TaskIcon />
        <span className="shrink-0 font-medium whitespace-nowrap tabular-nums">{ticket.key}</span>
        <span className="ml-auto flex shrink-0 gap-1">
          {canEdit && !editing && (
            <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
              <Pencil />
              Edit
            </Button>
          )}
          {canDelete && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Delete ticket"
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 />
            </Button>
          )}
          <DialogClose render={<Button variant="ghost" size="icon-sm" aria-label="Close" />}>
            <X />
          </DialogClose>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-8">
          {editing ? (
            <>
              <DialogTitle className="sr-only">Edit {ticket.key}</DialogTitle>
              <TicketForm
                ticket={ticket}
                projects={projects}
                users={users}
                currentUser={user}
                onCancel={() => setEditing(false)}
                onSaved={(saved) => {
                  onSaved(saved);
                  setEditing(false);
                }}
              />
            </>
          ) : (
            <div className="space-y-5">
              <DialogTitle className="text-xl leading-snug font-semibold break-words sm:text-2xl">{ticket.title}</DialogTitle>
              <section aria-labelledby="desc-title">
                <h3 id="desc-title" className="mb-1.5 text-sm font-semibold">Description</h3>
                <DialogDescription className="max-w-prose text-sm leading-relaxed whitespace-pre-line text-foreground">
                  {ticket.summary}
                </DialogDescription>
              </section>
            </div>
          )}

          <ReviewSection ticket={ticket} currentUser={user} onSaved={onSaved} />

          <DeadlineHistory ticket={ticket} users={users} />
        </div>

        <aside className="space-y-5">
          <StatusControl ticket={ticket} currentUser={user} onSaved={onSaved} />

          <div className="rounded-[4px] border">
            <h3 className="border-b px-4 py-2.5 text-sm font-semibold">Details</h3>
            <dl className="grid grid-cols-[6rem_1fr] items-start gap-x-3 gap-y-4 p-4 text-sm">
              <dt className="pt-0.5 text-muted-foreground">
                {ticket.assignees.length > 1 ? "Assignees" : "Assignee"}
              </dt>
              <dd><AssigneeList ticket={ticket} /></dd>

              <dt className="text-muted-foreground">Reporter</dt>
              <dd>
                {creator ? (
                  <span className="flex items-center gap-2">
                    <UserAvatar name={creator.full_name} userId={creator.id} size="sm" />
                    {creator.full_name}
                  </span>
                ) : (
                  "A former member"
                )}
              </dd>

              <dt className="text-muted-foreground">Priority</dt>
              <dd><PriorityMark priority={ticket.priority} showLabel /></dd>

              <dt className="text-muted-foreground">Due</dt>
              <dd>{ticket.deadline ? <TicketDeadline ticket={ticket} className="text-sm" /> : "None"}</dd>

              <dt className="text-muted-foreground">Labels</dt>
              <dd>{ticket.labels.length ? <Labels labels={ticket.labels} /> : "None"}</dd>

              <dt className="text-muted-foreground">Project</dt>
              <dd>{project?.name ?? "Unknown"}</dd>

              <dt className="text-muted-foreground">Drive link</dt>
              <dd>{ticket.drive_link_required ? "Required" : "Not required"}</dd>
            </dl>
          </div>

          {can(user, "ticket:deadline", ticket) && (
            <DeadlineSection key={ticket.deadline ?? "none"} ticket={ticket} onSaved={onSaved} />
          )}

          <p className="space-y-0.5 text-xs text-muted-foreground">
            <span className="block">Created {formatDate(ticket.created_at)}</span>
            <span className="block">Updated {timeAgo(ticket.updated_at)}</span>
          </p>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${ticket.key}?`}
        description="The ticket and its history are removed for everyone. This can't be undone."
        confirmLabel="Delete ticket"
        onConfirm={async () => {
          try {
            await deleteTicket(ticket.id);
          } catch (err) {
            throw new Error(messageFrom(err, "The ticket wasn't deleted. Try again."));
          }
          onDeleted(ticket.id);
          onOpenChange(false);
        }}
      />
    </>
  );
}

/** Admins move the ticket from here; everyone else sees the lozenge. */
function StatusControl({
  ticket,
  currentUser,
  onSaved,
}: {
  ticket: Ticket;
  currentUser: User | null;
  onSaved: (ticket: Ticket) => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!can(currentUser, "ticket:status")) {
    return (
      <div className="space-y-1.5">
        <StatusLozenge status={ticket.status} className="h-7 px-2.5 text-xs" />
        <p className="text-xs text-muted-foreground">Moves through review. Admins can move it directly.</p>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <div className="w-44">
          <OptionSelect
            aria-label="Status"
            value={ticket.status}
            options={statusOptions}
            onChange={async (value) => {
              setSaving(true);
              setError(null);
              try {
                onSaved(await updateTicket(ticket.id, { status: value as TicketStatus }));
              } catch (err) {
                setError(messageFrom(err, "The status wasn't changed. Try again."));
              } finally {
                setSaving(false);
              }
            }}
          />
        </div>
        {saving && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
      </div>
      <FormError message={error} />
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h3 className="mb-2 text-sm font-semibold">{children}</h3>;
}

/** Submit work for review, or approve / send back work that's waiting. */
function ReviewSection({
  ticket,
  currentUser,
  onSaved,
}: {
  ticket: Ticket;
  currentUser: User | null;
  onSaved: (ticket: Ticket) => void;
}) {
  const [driveLink, setDriveLink] = useState(ticket.drive_link ?? "");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState<null | "submit" | "approve" | "request_changes">(null);
  const [error, setError] = useState<string | null>(null);

  if (!currentUser) return null;

  const isAssignee = assigneeIdsOf(ticket).includes(currentUser.id);
  const canSubmit =
    ticket.status !== "review" &&
    ticket.status !== "done" &&
    (isAssignee ||
      (currentUser.role === "head" && ticket.created_by === currentUser.id) ||
      currentUser.role === "admin");
  const canReview = ticket.status === "review" && can(currentUser, "ticket:review");

  async function run(
    kind: "submit" | "approve" | "request_changes",
    action: () => Promise<Ticket>,
  ) {
    setBusy(kind);
    setError(null);
    try {
      onSaved(await action());
      setFeedback("");
    } catch (err) {
      setError(messageFrom(err, "That didn't go through. Try again."));
    } finally {
      setBusy(null);
    }
  }

  const feedbackNote = ticket.review_feedback && (
    <div className="rounded-md border-l-2 border-status-review bg-muted/50 px-4 py-3 text-sm">
      <p className="font-medium">
        {ticket.status === "done" ? "Reviewer's note" : "Changes requested"}
      </p>
      <p className="mt-1 whitespace-pre-line text-muted-foreground">{ticket.review_feedback}</p>
    </div>
  );

  const submittedLink = ticket.drive_link && (
    <a
      href={ticket.drive_link}
      target="_blank"
      rel="noreferrer noopener"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
    >
      <ExternalLink className="size-3.5" />
      Open the submitted work
    </a>
  );

  if (canReview) {
    return (
      <section aria-labelledby="review-title" className="space-y-4 rounded-[4px] border border-status-review/50 bg-[#f3f0ff] p-4 dark:bg-[#2b2541]">
        <h3 id="review-title" className="text-sm font-semibold">Waiting for your review</h3>
        <p className="text-sm text-muted-foreground">
          Submitted {ticket.submitted_at ? formatIstDateTime(ticket.submitted_at) : "recently"}.
        </p>
        {submittedLink}
        <Field label="Feedback" hint="Required when you send it back.">
          {(id) => (
            <Textarea
              id={id}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={3}
              placeholder="What's good, and what still needs work?"
            />
          )}
        </Field>
        <FormError message={error} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            disabled={busy !== null}
            onClick={() => {
              if (!feedback.trim()) {
                setError("Say what needs to change before sending it back.");
                return;
              }
              run("request_changes", () => reviewTicket(ticket.id, "request_changes", feedback.trim()));
            }}
          >
            {busy === "request_changes" && <Loader2 className="animate-spin" />}
            Request changes
          </Button>
          <Button
            disabled={busy !== null}
            onClick={() => run("approve", () => reviewTicket(ticket.id, "approve", feedback.trim()))}
          >
            {busy === "approve" && <Loader2 className="animate-spin" />}
            Approve
          </Button>
        </div>
      </section>
    );
  }

  if (ticket.status === "review") {
    return (
      <section className="space-y-3">
        <SectionTitle>In review</SectionTitle>
        <p className="text-sm text-muted-foreground">
          Submitted {ticket.submitted_at ? formatIstDateTime(ticket.submitted_at) : "recently"}. A head or admin will approve it or send it back.
        </p>
        {submittedLink}
      </section>
    );
  }

  if (canSubmit) {
    return (
      <section aria-labelledby="submit-title" className="space-y-4">
        <h3 id="submit-title" className="text-sm font-semibold">Hand in the work</h3>
        {feedbackNote}
        {ticket.drive_link_required && (
          <Field label="Google Drive link" hint="Share it with the team first, so reviewers can open it.">
            {(id) => (
              <Input
                id={id}
                type="url"
                inputMode="url"
                value={driveLink}
                onChange={(e) => setDriveLink(e.target.value)}
                placeholder="https://drive.google.com/…"
              />
            )}
          </Field>
        )}
        <FormError message={error} />
        <div className="flex justify-end">
          <Button
            disabled={busy !== null}
            onClick={() => {
              if (ticket.drive_link_required && !driveLink.trim()) {
                setError("Add the Google Drive link to your work first.");
                return;
              }
              run("submit", () => submitTicketForReview(ticket.id, driveLink.trim()));
            }}
          >
            {busy === "submit" && <Loader2 className="animate-spin" />}
            Submit for review
          </Button>
        </div>
      </section>
    );
  }

  if (ticket.status === "done") {
    return feedbackNote || submittedLink ? (
      <section className="space-y-3">
        <SectionTitle>Approved</SectionTitle>
        {feedbackNote}
        {submittedLink}
      </section>
    ) : null;
  }

  return null;
}

function DeadlineSection({
  ticket,
  onSaved,
}: {
  ticket: Ticket;
  onSaved: (ticket: Ticket) => void;
}) {
  const [value, setValue] = useState(toIstDateTimeLocal(ticket.deadline));
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changed = value !== toIstDateTimeLocal(ticket.deadline);

  async function save(next: string | null) {
    if (next && !toApiIstTimestamp(next)) {
      setError("Enter the deadline as a date and time.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      onSaved(await updateTicketDeadline(ticket.id, next, reason.trim()));
    } catch (err) {
      setError(messageFrom(err, "The deadline wasn't changed. Try again."));
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="deadline-title" className="space-y-3 rounded-[4px] border p-4">
      <h3 id="deadline-title" className="text-sm font-semibold">Deadline</h3>
      <div className="grid gap-3">
        <Field label="Due (IST)">
          {(id) => (
            <DateTimeInput id={id} value={value} onChange={setValue} timeLabel="Due time" />
          )}
        </Field>
        <Field label="Reason for the change">
          {(id) => (
            <Input
              id={id}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Parts arrived late"
            />
          )}
        </Field>
      </div>
      <FormError message={error} />
      <div className="flex flex-wrap justify-end gap-2">
        {ticket.deadline && (
          <Button variant="ghost" size="sm" disabled={saving} onClick={() => save(null)}>
            Remove
          </Button>
        )}
        <Button size="sm" disabled={saving || !changed || !value} onClick={() => save(value)}>
          {saving && <Loader2 className="animate-spin" />}
          {ticket.deadline ? "Move deadline" : "Set deadline"}
        </Button>
      </div>
    </section>
  );
}

function DeadlineHistory({ ticket, users }: { ticket: Ticket; users: User[] }) {
  if (ticket.deadline_history.length === 0) return null;

  return (
    <section aria-labelledby="history-title">
      <h3 id="history-title" className="mb-3 text-sm font-semibold">Activity</h3>
      <ol className="space-y-3 border-l border-border pl-4 text-sm">
        {ticket.deadline_history.map((entry) => {
          const who = users.find((u) => u.id === entry.changed_by)?.full_name ?? "Someone";
          return (
            <li key={entry.id}>
              <p>
                <span className="font-medium">{who}</span>{" "}
                {entry.new_deadline
                  ? `set it to ${formatIstDateTime(entry.new_deadline)}`
                  : "removed the deadline"}
                {entry.previous_deadline && (
                  <span className="text-muted-foreground"> (was {formatIstDateTime(entry.previous_deadline)})</span>
                )}
              </p>
              {entry.reason && <p className="text-muted-foreground">{entry.reason}</p>}
              <p className="text-xs text-muted-foreground">{timeAgo(entry.changed_at)}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function AssigneeList({ ticket }: { ticket: Ticket }) {
  const people = assigneesOf(ticket);

  if (people.length === 0) {
    return (
      <span className="flex items-center gap-2 text-muted-foreground">
        <UnassignedAvatar />
        Unassigned
      </span>
    );
  }

  return (
    <ul className="space-y-1.5">
      {people.map((person) => (
        <li key={person.id} className="flex items-center gap-2">
          <UserAvatar name={person.name} userId={person.id} size="sm" />
          {person.name}
        </li>
      ))}
    </ul>
  );
}

function TicketForm({
  ticket,
  projects,
  users,
  currentUser,
  onCancel,
  onSaved,
}: {
  ticket: Ticket;
  projects: Project[];
  users: User[];
  currentUser: User | null;
  onCancel: () => void;
  onSaved: (ticket: Ticket) => void;
}) {
  const shared = ticket.assignees.length > 1;

  const [title, setTitle] = useState(ticket.title);
  const [summary, setSummary] = useState(ticket.summary);
  const [projectId, setProjectId] = useState(String(ticket.project_id));
  const [assignee, setAssignee] = useState(
    ticket.assignee ? String(ticket.assignee.id) : UNASSIGNED,
  );
  const [priority, setPriority] = useState<Priority>(ticket.priority);
  const [labels, setLabels] = useState(ticket.labels.join(", "));
  const [driveLinkRequired, setDriveLinkRequired] = useState(ticket.drive_link_required);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!title.trim() || !summary.trim()) {
      setError("A ticket needs a title and a summary.");
      return;
    }

    // Send only what changed, so an assignee the current user isn't
    // allowed to pick doesn't block unrelated edits.
    const changes: TicketUpdate = {};
    const assigneeId = assignee === UNASSIGNED ? null : Number(assignee);
    const nextLabels = parseLabels(labels);

    if (title.trim() !== ticket.title) changes.title = title.trim();
    if (summary.trim() !== ticket.summary) changes.summary = summary.trim();
    if (Number(projectId) !== ticket.project_id) changes.project_id = Number(projectId);
    if (!shared && assigneeId !== (ticket.assignee?.id ?? null)) changes.assignee_id = assigneeId;
    if (priority !== ticket.priority) changes.priority = priority;
    if (nextLabels.join(",") !== ticket.labels.join(",")) changes.labels = nextLabels;
    if (driveLinkRequired !== ticket.drive_link_required) changes.drive_link_required = driveLinkRequired;

    if (Object.keys(changes).length === 0) {
      onCancel();
      return;
    }

    setSaving(true);
    setError(null);

    try {
      onSaved(await updateTicket(ticket.id, changes));
    } catch (err) {
      setError(messageFrom(err, "Your changes weren't saved. Try again."));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" aria-label="Edit ticket">
      <h3 className="text-base font-semibold">Edit {ticket.key}</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Priority">
          {(id) => (
            <OptionSelect id={id} value={priority} onChange={(v) => setPriority(v as Priority)} options={priorityOptions} />
          )}
        </Field>
        <Field label={shared ? "Assignees" : "Assignee"} hint={shared ? "Shared ticket. Create a new one to change who works on it." : undefined}>
          {(id) =>
            shared ? (
              <div id={id} className="pt-1 text-sm"><AssigneeList ticket={ticket} /></div>
            ) : (
              <OptionSelect
                id={id}
                value={assignee}
                onChange={setAssignee}
                options={assigneeOptions(currentUser, users, ticket.assignee)}
              />
            )
          }
        </Field>
        <Field label="Project">
          {(id) => (
            <OptionSelect id={id} value={projectId} onChange={setProjectId} options={projectOptions(projects)} />
          )}
        </Field>
      </div>

      <Field label="Title">
        {(id) => (
          <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={255} />
        )}
      </Field>

      <Field label="Summary">
        {(id) => (
          <Textarea id={id} value={summary} onChange={(e) => setSummary(e.target.value)} rows={6} />
        )}
      </Field>

      <Field label="Labels" hint="Separate labels with commas.">
        {(id) => <Input id={id} value={labels} onChange={(e) => setLabels(e.target.value)} />}
      </Field>

      <label className="flex items-start gap-2.5 text-sm">
        <input
          type="checkbox"
          checked={driveLinkRequired}
          onChange={(e) => setDriveLinkRequired(e.target.checked)}
          className="mt-0.5 size-4 accent-primary"
        />
        <span>
          <span className="block font-medium">Require a Google Drive link</span>
          <span className="text-muted-foreground">Assignees attach their work when they submit it for review.</span>
        </span>
      </label>

      <FormError message={error} />

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />}
          Save changes
        </Button>
      </div>
    </form>
  );
}
