"use client";

import { useState } from "react";
import { Clock, Loader2, MapPin, Pencil, Trash2, UsersRound } from "lucide-react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Field, FormError, OptionSelect } from "@/components/common/form-field";
import { UserAvatar } from "@/components/common/user-avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { messageFrom } from "@/lib/api";
import {
  CATEGORY_META,
  CATEGORY_SINGULAR,
  type EventAudience,
  type EventCategory,
  type EventInput,
  type TeamEvent,
  addDays,
  audienceLabel,
  createEvent,
  dayTitle,
  deleteEvent,
  istDay,
  istTime,
  updateEvent,
} from "@/lib/events";
import { toApiIstTimestamp, toIstDateTimeLocal } from "@/lib/ist";
import { can } from "@/lib/rbac";
import { DEPARTMENTS } from "@/lib/users";
import type { User } from "@/types/auth";

export function CategoryDot({ category, className }: { category: keyof typeof CATEGORY_META; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block size-2.5 shrink-0 rounded-[2px] ${className ?? ""}`}
      style={{ background: CATEGORY_META[category].color }}
    />
  );
}

export function whenText(event: Pick<TeamEvent, "starts_at" | "ends_at" | "all_day">): string {
  const startDay = istDay(event.starts_at);
  const endDay = event.ends_at ? istDay(new Date(new Date(event.ends_at).getTime() - 1)) : startDay;
  if (event.all_day) {
    return startDay === endDay ? `${dayTitle(startDay)}, all day` : `${dayTitle(startDay)} to ${dayTitle(endDay)}`;
  }
  const start = `${dayTitle(startDay)}, ${istTime(event.starts_at)}`;
  if (!event.ends_at) return `${start} IST`;
  return startDay === istDay(event.ends_at)
    ? `${start} to ${istTime(event.ends_at)} IST`
    : `${start} to ${dayTitle(istDay(event.ends_at))}, ${istTime(event.ends_at)} IST`;
}

type Mode = { kind: "view"; event: TeamEvent } | { kind: "create"; day: string } | { kind: "edit"; event: TeamEvent };

export function EventDialog({
  mode,
  users,
  currentUser,
  onClose,
  onSaved,
  onDeleted,
}: {
  mode: Mode | null;
  users: User[];
  currentUser: User | null;
  onClose: () => void;
  onSaved: (event: TeamEvent) => void;
  onDeleted: (id: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lastMode, setLastMode] = useState(mode);
  if (mode !== lastMode) {
    setLastMode(mode);
    setEditing(false);
  }

  const event = mode && mode.kind !== "create" ? mode.event : null;
  const showForm = mode?.kind === "create" || mode?.kind === "edit" || editing;
  const canEdit = event ? can(currentUser, "event:edit", event) : false;
  const creator = event ? users.find((u) => u.id === event.created_by) : undefined;

  return (
    <Dialog open={mode !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {mode && showForm ? (
          <EventForm
            key={event?.id ?? "new"}
            event={event}
            day={mode.kind === "create" ? mode.day : undefined}
            currentUser={currentUser}
            onCancel={() => (event && editing ? setEditing(false) : onClose())}
            onSaved={(saved) => {
              onSaved(saved);
              onClose();
            }}
          />
        ) : event ? (
          <>
            <div className="flex items-center gap-2 pr-8 text-sm text-muted-foreground">
              <CategoryDot category={event.category} />
              {CATEGORY_SINGULAR[event.category]}
            </div>
            <DialogTitle className="text-xl leading-snug font-semibold">{event.title}</DialogTitle>
            <dl className="space-y-2.5 text-sm">
              <div className="flex gap-3">
                <dt><Clock className="mt-0.5 size-4 text-muted-foreground" aria-label="When" /></dt>
                <dd>{whenText(event)}</dd>
              </div>
              {event.location && (
                <div className="flex gap-3">
                  <dt><MapPin className="mt-0.5 size-4 text-muted-foreground" aria-label="Where" /></dt>
                  <dd>{event.location}</dd>
                </div>
              )}
              <div className="flex gap-3">
                <dt><UsersRound className="mt-0.5 size-4 text-muted-foreground" aria-label="Who it's for" /></dt>
                <dd>{audienceLabel(event)}</dd>
              </div>
            </dl>
            {event.description ? (
              <DialogDescription className="text-sm leading-relaxed whitespace-pre-line text-foreground">
                {event.description}
              </DialogDescription>
            ) : (
              <DialogDescription className="sr-only">No description.</DialogDescription>
            )}
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {creator && <UserAvatar name={creator.full_name} userId={creator.id} size="xs" />}
              Added by {creator?.full_name ?? "a former member"}
            </div>
            {canEdit && (
              <DialogFooter>
                <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
                  <Trash2 />
                  Delete
                </Button>
                <Button variant="secondary" onClick={() => setEditing(true)}>
                  <Pencil />
                  Edit
                </Button>
              </DialogFooter>
            )}
          </>
        ) : null}
      </DialogContent>

      {event && (
        <ConfirmDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          title={`Delete "${event.title}"?`}
          description="It's removed from everyone's calendar."
          confirmLabel="Delete event"
          onConfirm={async () => {
            try {
              await deleteEvent(event.id);
            } catch (err) {
              throw new Error(messageFrom(err, "The event wasn't deleted. Try again."));
            }
            onDeleted(event.id);
            onClose();
          }}
        />
      )}
    </Dialog>
  );
}

function EventForm({
  event,
  day,
  currentUser,
  onCancel,
  onSaved,
}: {
  event: TeamEvent | null;
  day?: string;
  currentUser: User | null;
  onCancel: () => void;
  onSaved: (event: TeamEvent) => void;
}) {
  const isAdmin = currentUser?.role === "admin";
  const ownDepartment = currentUser?.department ?? "";
  const startDay = event ? istDay(event.starts_at) : (day ?? "");

  const [title, setTitle] = useState(event?.title ?? "");
  const [category, setCategory] = useState<EventCategory>(event?.category ?? "meeting");
  const [audience, setAudience] = useState<EventAudience>(event?.audience ?? "everyone");
  const [department, setDepartment] = useState(event?.department ?? (isAdmin ? DEPARTMENTS[0] : ownDepartment));
  const [allDay, setAllDay] = useState(event?.all_day ?? false);
  const [start, setStart] = useState(event ? toIstDateTimeLocal(event.starts_at) : `${startDay}T17:00`);
  // All-day events end at midnight after their last day; show that last day.
  const [end, setEnd] = useState(() => {
    if (!event?.ends_at) return `${startDay}T19:00`;
    if (event.all_day) return `${istDay(new Date(new Date(event.ends_at).getTime() - 1))}T00:00`;
    return toIstDateTimeLocal(event.ends_at);
  });
  const [location, setLocation] = useState(event?.location ?? "");
  const [description, setDescription] = useState(event?.description ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audienceOptions = [
    { value: "everyone", label: "Everyone" },
    { value: "department", label: isAdmin ? "One department" : `${ownDepartment} department` },
    { value: "leads", label: "Heads and admins" },
  ];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Give the event a title.");
      return;
    }

    let startsAt: string | null;
    let endsAt: string | null;
    if (allDay) {
      const first = start.slice(0, 10);
      const last = end.slice(0, 10) || first;
      startsAt = toApiIstTimestamp(`${first}T00:00`);
      endsAt = toApiIstTimestamp(`${addDays(last, 1)}T00:00`);
    } else {
      startsAt = toApiIstTimestamp(start);
      endsAt = end ? toApiIstTimestamp(end) : null;
    }
    if (!startsAt || (end && !endsAt)) {
      setError("Enter the start and end as dates and times.");
      return;
    }
    if (endsAt && endsAt < startsAt) {
      setError("The event can't end before it starts.");
      return;
    }

    const payload: EventInput = {
      title: title.trim(),
      description: description.trim(),
      category,
      audience,
      department: audience === "department" ? (isAdmin ? department : ownDepartment) : null,
      location: location.trim() || null,
      starts_at: startsAt,
      ends_at: endsAt,
      all_day: allDay,
    };

    setSaving(true);
    setError(null);
    try {
      onSaved(event ? await updateEvent(event.id, payload) : await createEvent(payload));
    } catch (err) {
      setError(messageFrom(err, "The event wasn't saved. Try again."));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" aria-label={event ? "Edit event" : "Add event"}>
      <DialogTitle className="text-lg font-semibold">{event ? "Edit event" : "Add event"}</DialogTitle>
      <DialogDescription className="sr-only">Times are in IST.</DialogDescription>

      <Field label="Title">
        {(id) => (
          <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder="Weekly sync" autoFocus />
        )}
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category">
          {(id) => (
            <OptionSelect
              id={id}
              value={category}
              onChange={(v) => setCategory(v as EventCategory)}
              options={(Object.keys(CATEGORY_SINGULAR) as EventCategory[]).map((c) => ({
                value: c,
                label: (
                  <span className="flex items-center gap-2">
                    <CategoryDot category={c} />
                    {CATEGORY_SINGULAR[c]}
                  </span>
                ),
              }))}
            />
          )}
        </Field>
        <Field label="Who sees it">
          {(id) => (
            <OptionSelect id={id} value={audience} onChange={(v) => setAudience(v as EventAudience)} options={audienceOptions} />
          )}
        </Field>
      </div>

      {audience === "department" && isAdmin && (
        <Field label="Department">
          {(id) => (
            <OptionSelect
              id={id}
              value={department}
              onChange={setDepartment}
              options={DEPARTMENTS.map((d) => ({ value: d, label: d }))}
            />
          )}
        </Field>
      )}

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} className="size-4 accent-primary" />
        All day
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={allDay ? "First day" : "Starts (IST)"}>
          {(id) =>
            allDay ? (
              <Input id={id} type="date" value={start.slice(0, 10)} onChange={(e) => setStart(`${e.target.value}T00:00`)} />
            ) : (
              <Input id={id} type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} />
            )
          }
        </Field>
        <Field label={allDay ? "Last day" : "Ends (IST)"}>
          {(id) =>
            allDay ? (
              <Input id={id} type="date" value={end.slice(0, 10)} onChange={(e) => setEnd(`${e.target.value}T00:00`)} />
            ) : (
              <Input id={id} type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} />
            )
          }
        </Field>
      </div>

      <Field label="Location">
        {(id) => <Input id={id} value={location} onChange={(e) => setLocation(e.target.value)} maxLength={200} placeholder="Workshop, DTU" />}
      </Field>

      <Field label="Details">
        {(id) => <Textarea id={id} value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />}
      </Field>

      <FormError message={error} />

      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="animate-spin" />}
          {event ? "Save event" : "Add event"}
        </Button>
      </DialogFooter>
    </form>
  );
}
