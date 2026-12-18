export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/**
 * The API stores naive UTC timestamps (no offset). Parse them as UTC so
 * they display in the viewer's local time.
 */
export function parseApiDate(value: string): Date {
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value}Z`);
}

export function formatDate(value: string | null): string {
  if (!value) return "No deadline";

  // Deadlines are dates; read the calendar date without shifting zones.
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);

  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

export function timeAgo(value: string): string {
  const seconds = (parseApiDate(value).getTime() - Date.now()) / 1000;
  const abs = Math.abs(seconds);

  if (abs < 60) return "just now";
  if (abs < 3600) return relative.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return relative.format(Math.round(seconds / 3600), "hour");
  if (abs < 86400 * 30) return relative.format(Math.round(seconds / 86400), "day");

  return parseApiDate(value).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

/** Days from today until a deadline; negative when overdue. */
export function daysUntil(value: string): number {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Math.round(
    (new Date(y, m - 1, d).getTime() - today.getTime()) / 86400000,
  );
}

/** Hours from now until the timestamp; negative once it has passed. */
export function hoursUntil(value: string): number {
  return (parseApiDate(value).getTime() - Date.now()) / 3_600_000;
}
