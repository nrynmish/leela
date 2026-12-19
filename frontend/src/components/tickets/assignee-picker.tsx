"use client";

import { useState } from "react";
import { Check, Search, X } from "lucide-react";

import { UserAvatar } from "@/components/common/user-avatar";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

/** Searchable multi-select of the people the current user may assign. */
export function AssigneePicker({
  id,
  people,
  value,
  onChange,
}: {
  id?: string;
  people: User[];
  value: number[];
  onChange: (ids: number[]) => void;
}) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const selected = value
    .map((userId) => people.find((p) => p.id === userId))
    .filter((p): p is User => Boolean(p));

  const matches = people.filter(
    (p) =>
      !q ||
      p.full_name.toLowerCase().includes(q) ||
      p.roll_no.toLowerCase().includes(q) ||
      p.department.toLowerCase().includes(q),
  );

  function toggle(userId: number) {
    onChange(
      value.includes(userId)
        ? value.filter((v) => v !== userId)
        : [...value, userId],
    );
  }

  return (
    <div className="rounded-md border border-input">
      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 border-b border-border p-2">
          {selected.map((person) => (
            <li key={person.id}>
              <button
                type="button"
                onClick={() => toggle(person.id)}
                className="inline-flex items-center gap-1.5 rounded-sm bg-muted py-0.5 pr-1.5 pl-1 text-xs font-medium hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                aria-label={`Remove ${person.full_name}`}
              >
                <UserAvatar name={person.full_name} userId={person.id} size="xs" />
                {person.full_name}
                <X className="size-3 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, roll number or team"
          className="rounded-none border-0 pl-8 shadow-none focus-visible:ring-0"
        />
      </div>

      <ul className="max-h-44 overflow-y-auto border-t border-border py-1" role="listbox" aria-multiselectable>
        {matches.length === 0 && (
          <li className="px-3 py-2 text-sm text-muted-foreground">
            {people.length === 0 ? "There's nobody you can assign yet." : "No one matches that search."}
          </li>
        )}
        {matches.map((person) => {
          const isSelected = value.includes(person.id);

          return (
            <li key={person.id} role="option" aria-selected={isSelected}>
              <button
                type="button"
                onClick={() => toggle(person.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none",
                  isSelected && "font-medium",
                )}
              >
                <span
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-[3px] border",
                    isSelected ? "border-primary bg-primary text-primary-foreground" : "border-input",
                  )}
                >
                  {isSelected && <Check className="size-3" />}
                </span>
                <span className="min-w-0 flex-1 truncate">{person.full_name}</span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {person.department}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
