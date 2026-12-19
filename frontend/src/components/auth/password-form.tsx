"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";

import { Field, FormError } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { messageFrom } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";

/**
 * New password, typed twice. Asks for the current one unless the person
 * is on a temporary password they just signed in with.
 */
export function PasswordForm({
  askCurrent,
  submitLabel,
  onDone,
  className,
}: {
  askCurrent: boolean;
  submitLabel: string;
  onDone?: () => void;
  className?: string;
}) {
  const changePassword = useAuthStore((state) => state.changePassword);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (next.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (next !== again) {
      setError("The two new passwords don't match.");
      return;
    }

    setBusy(true);
    try {
      await changePassword({
        current_password: askCurrent ? current : undefined,
        new_password: next,
      });
      setCurrent("");
      setNext("");
      setAgain("");
      onDone?.();
    } catch (err) {
      setError(messageFrom(err, "The password wasn't changed. Try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={className ?? "space-y-4"}>
      {askCurrent && (
        <Field label="Current password">
          {(id) => (
            <Input
              id={id}
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
            />
          )}
        </Field>
      )}
      <Field label="New password" hint="At least 8 characters.">
        {(id) => (
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            required
            minLength={8}
          />
        )}
      </Field>
      <Field label="New password again">
        {(id) => (
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            value={again}
            onChange={(e) => setAgain(e.target.value)}
            required
          />
        )}
      </Field>
      <FormError message={error} />
      <Button type="submit" disabled={busy}>
        {busy && <Loader2 className="animate-spin" />}
        {submitLabel}
      </Button>
    </form>
  );
}
