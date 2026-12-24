"use client";

import { Input } from "@/components/ui/input";

/**
 * A date and a time side by side, read and written as one
 * "YYYY-MM-DDTHH:MM" string ("" when empty). Picking a date with no time
 * yet fills in `defaultTime`, so a deadline means the end of that day.
 */
export function DateTimeInput({
  id,
  value,
  onChange,
  defaultTime = "23:59",
  timeLabel = "Time",
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  defaultTime?: string;
  timeLabel?: string;
}) {
  const date = value.slice(0, 10);
  const time = value.slice(11, 16);

  return (
    <div className="grid gap-2 min-[360px]:grid-cols-[minmax(0,1fr)_8.5rem]">
      <Input
        id={id}
        type="date"
        value={date}
        onChange={(e) => {
          const nextDate = e.target.value;
          onChange(nextDate ? `${nextDate}T${time || defaultTime}` : "");
        }}
      />
      <Input
        type="time"
        aria-label={timeLabel}
        value={time}
        disabled={!date}
        onChange={(e) => onChange(`${date}T${e.target.value || defaultTime}`)}
      />
    </div>
  );
}
