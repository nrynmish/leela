import { apiFetch } from "@/lib/api";

export type EventCategory =
  | "meeting"
  | "build"
  | "testing"
  | "competition"
  | "workshop"
  | "social"
  | "other";

export type EventAudience = "everyone" | "department" | "leads";

export interface TeamEvent {
  id: number;
  title: string;
  description: string;
  category: EventCategory;
  audience: EventAudience;
  department: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  all_day: boolean;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export type EventInput = Omit<TeamEvent, "id" | "created_by" | "created_at" | "updated_at">;

/** Ticket deadlines show on the calendar as a category of their own. */
export type CalendarCategory = EventCategory | "deadline";

export const CATEGORIES: { value: CalendarCategory; label: string; color: string }[] = [
  { value: "meeting", label: "Meetings", color: "#1f5fd6" },
  { value: "build", label: "Build sessions", color: "#c25100" },
  { value: "testing", label: "Field testing", color: "#1f845a" },
  { value: "competition", label: "Competitions", color: "#c9372c" },
  { value: "workshop", label: "Workshops", color: "#7458d1" },
  { value: "social", label: "Socials", color: "#943d73" },
  { value: "other", label: "Other", color: "#626f86" },
  { value: "deadline", label: "Ticket deadlines", color: "#206a83" },
];

export const CATEGORY_META = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, c]),
) as Record<CalendarCategory, (typeof CATEGORIES)[number]>;

/** Singular name for one event's category, used in forms. */
export const CATEGORY_SINGULAR: Record<EventCategory, string> = {
  meeting: "Meeting",
  build: "Build session",
  testing: "Field testing",
  competition: "Competition",
  workshop: "Workshop",
  social: "Social",
  other: "Other",
};

export function audienceLabel(event: Pick<TeamEvent, "audience" | "department">): string {
  if (event.audience === "everyone") return "Everyone";
  if (event.audience === "leads") return "Heads and admins";
  return `${event.department ?? "One"} department`;
}

export function getEvents(start: string, end: string): Promise<TeamEvent[]> {
  const params = new URLSearchParams({ start, end });
  return apiFetch(`/events?${params}`);
}

export function createEvent(payload: EventInput): Promise<TeamEvent> {
  return apiFetch("/events", { method: "POST", body: JSON.stringify(payload) });
}

export function updateEvent(id: number, payload: Partial<EventInput>): Promise<TeamEvent> {
  return apiFetch(`/events/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
}

export function deleteEvent(id: number): Promise<void> {
  return apiFetch(`/events/${id}`, { method: "DELETE" });
}

// ---- IST calendar days -------------------------------------------------
// The team works in IST, so a "day" on the calendar is an IST day,
// whatever the browser's time zone. Days are handled as "YYYY-MM-DD".

const dayParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The IST day a timestamp falls on. */
export function istDay(value: string | Date): string {
  return dayParts.format(typeof value === "string" ? new Date(value) : value);
}

export function istToday(): string {
  return istDay(new Date());
}

function toUtcDate(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUtcDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function addDays(day: string, n: number): string {
  const date = toUtcDate(day);
  date.setUTCDate(date.getUTCDate() + n);
  return fromUtcDate(date);
}

export function addMonths(day: string, n: number): string {
  const date = toUtcDate(day.slice(0, 8) + "01");
  date.setUTCMonth(date.getUTCMonth() + n);
  return fromUtcDate(date);
}

/** Monday-first weekday, 0 = Monday. */
export function weekday(day: string): number {
  return (toUtcDate(day).getUTCDay() + 6) % 7;
}

/** The 6 × 7 grid of days shown for the month containing `day`. */
export function monthGrid(day: string): string[] {
  const first = day.slice(0, 8) + "01";
  const start = addDays(first, -weekday(first));
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/** IST midnight at the start of `day`, as an API timestamp. */
export function istStartOf(day: string): string {
  return new Date(toUtcDate(day).getTime() - (5 * 60 + 30) * 60 * 1000).toISOString();
}

export function monthTitle(day: string): string {
  return toUtcDate(day).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });
}

export function dayTitle(day: string): string {
  return toUtcDate(day).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

export function istTime(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

/** Every IST day an event covers, capped so a bad range can't run away. */
export function daysCovered(startsAt: string, endsAt: string | null): string[] {
  const first = istDay(startsAt);
  // An event ending exactly at midnight doesn't spill into that day.
  const last = endsAt ? istDay(new Date(new Date(endsAt).getTime() - 1)) : first;
  const days = [first];
  for (let d = first; d < last && days.length < 62; ) {
    d = addDays(d, 1);
    days.push(d);
  }
  return days;
}
