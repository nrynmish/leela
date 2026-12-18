"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Field, FormError, OptionSelect } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { messageFrom } from "@/lib/api";
import { toApiIstTimestamp } from "@/lib/ist";
import { canAssign } from "@/lib/rbac";
import { parseLabels } from "@/lib/ticket-meta";
import { createBulkTickets, createTicket } from "@/lib/tickets";
import type {
  AssignmentMode,
  Priority,
  Project,
  Ticket,
  TicketStatus,
} from "@/lib/types";
import type { User } from "@/types/auth";

import { AssigneePicker } from "./assignee-picker";
import {
  creationStatusOptions,
  priorityOptions,
  projectOptions,
} from "./ticket-options";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: Project[];
  users: User[];
  currentUser: User | null;
  defaultProjectId?: number;
  onCreated: (tickets: Ticket[]) => void;
};

export function CreateTicketDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <CreateTicketForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function CreateTicketForm({
  onOpenChange,
  projects,
  users,
  currentUser,
  defaultProjectId,
  onCreated,
}: Props) {
  const openProjects = projects.filter((p) => p.status !== "done");

  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [projectId, setProjectId] = useState<string | null>(
    String(defaultProjectId ?? openProjects[0]?.id ?? "") || null,
  );
  const [assigneeIds, setAssigneeIds] = useState<number[]>([]);
  const [mode, setMode] = useState<AssignmentMode>("individual");
  const [deadline, setDeadline] = useState("");
  const [driveLinkRequired, setDriveLinkRequired] = useState(false);
  const [status, setStatus] = useState<TicketStatus>("backlog");
  const [priority, setPriority] = useState<Priority>("medium");
  const [labels, setLabels] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assignable = currentUser
    ? users.filter((u) => canAssign(currentUser, u))
    : [];
  const ticketCount =
    assigneeIds.length > 1 && mode === "individual" ? assigneeIds.length : 1;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!title.trim() || !summary.trim() || !projectId) {
      setError("Add a title, a summary and a project.");
      return;
    }

    if (deadline && !toApiIstTimestamp(deadline)) {
      setError("Enter the deadline as a date and time.");
      return;
    }

    setSaving(true);
    setError(null);

    const payload = {
      title: title.trim(),
      summary: summary.trim(),
      project_id: Number(projectId),
      assignee_id: assigneeIds[0] ?? null,
      status,
      priority,
      labels: parseLabels(labels),
      deadline: deadline || null,
      drive_link_required: driveLinkRequired,
    };

    try {
      if (assigneeIds.length > 1 || (assigneeIds.length === 1 && mode === "common")) {
        const result = await createBulkTickets({
          ...payload,
          assignee_ids: assigneeIds,
          assignment_mode: mode,
        });
        onCreated(result.tickets);
      } else {
        onCreated([await createTicket(payload)]);
      }
      onOpenChange(false);
    } catch (err) {
      setError(messageFrom(err, "The ticket wasn't created. Try again."));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <DialogHeader>
        <DialogTitle>New ticket</DialogTitle>
        <DialogDescription>
          Describe one piece of work someone can pick up and finish.
        </DialogDescription>
      </DialogHeader>

      <Field label="Title">
        {(id) => (
          <Input
            id={id}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Recalibrate the IMU after the chassis swap"
            maxLength={255}
            autoFocus
          />
        )}
      </Field>

      <Field label="Summary">
        {(id) => (
          <Textarea
            id={id}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="What needs doing, and how will we know it's done?"
            rows={4}
          />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Project">
          {(id) => (
            <OptionSelect
              id={id}
              value={projectId}
              onChange={setProjectId}
              options={projectOptions(openProjects)}
              placeholder="Choose a project"
            />
          )}
        </Field>
        <Field label="Starting status" hint="Backlog moves to To do, or In progress once assigned.">
          {(id) => (
            <OptionSelect
              id={id}
              value={status}
              onChange={(v) => setStatus(v as TicketStatus)}
              options={creationStatusOptions}
            />
          )}
        </Field>
        <Field label="Priority">
          {(id) => (
            <OptionSelect
              id={id}
              value={priority}
              onChange={(v) => setPriority(v as Priority)}
              options={priorityOptions}
            />
          )}
        </Field>
      </div>

      <Field label="Assignees" hint={assigneeIds.length === 0 ? "Leave empty to create it unassigned." : undefined}>
        {(id) => (
          <AssigneePicker
            id={id}
            people={assignable}
            value={assigneeIds}
            onChange={setAssigneeIds}
          />
        )}
      </Field>

      {assigneeIds.length > 1 && (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">How to split the work</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ["individual", "A ticket each", `${assigneeIds.length} tickets, one per person.`],
                ["common", "One shared ticket", "Everyone works on the same ticket."],
              ] as const
            ).map(([value, label, help]) => (
              <label
                key={value}
                className="flex cursor-pointer gap-2.5 rounded-md border border-input p-3 text-sm has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-2 has-focus-visible:ring-ring"
              >
                <input
                  type="radio"
                  name="assignment-mode"
                  value={value}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                  className="mt-0.5 accent-primary"
                />
                <span>
                  <span className="block font-medium">{label}</span>
                  <span className="text-muted-foreground">{help}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Deadline (IST)" hint="Overdue work that hasn't been submitted returns to the backlog.">
          {(id) => (
            <Input
              id={id}
              type="datetime-local"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          )}
        </Field>
        <label className="flex items-start gap-2.5 self-start pt-7 text-sm">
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
      </div>

      <Field label="Labels" hint="Separate labels with commas.">
        {(id) => (
          <Input
            id={id}
            value={labels}
            onChange={(e) => setLabels(e.target.value)}
            placeholder="sensors, firmware"
          />
        )}
      </Field>

      <FormError message={error} />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />}
          {ticketCount > 1 ? `Create ${ticketCount} tickets` : "Create ticket"}
        </Button>
      </DialogFooter>
    </form>
  );
}
