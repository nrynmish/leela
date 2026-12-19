"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { forgotPassword } from "@/lib/auth";

export function ForgotPasswordForm() {
  const [rollNo, setRollNo] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await forgotPassword(rollNo.trim());
      setSent(true);
    } catch {
      setError("Couldn't reach the Leela server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="text-center">
        <h1 className="text-base font-semibold">Request sent</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          An admin or your department head will see it on the People page and give you a
          temporary password. Message them on the team group so they know. You&apos;ll choose
          your own password the first time you sign in with it.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-block text-sm font-medium text-primary hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-center text-base font-semibold">Forgot your password?</h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        Enter your roll number and we&apos;ll ask an admin to reset it.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="roll-no" className="text-sm font-medium">
            Roll number
          </label>
          <Input
            id="roll-no"
            autoComplete="username"
            placeholder="24/EN/038"
            value={rollNo}
            onChange={(e) => setRollNo(e.target.value)}
            required
            autoFocus
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" className="h-10 w-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" />}
          Ask for a reset
        </Button>
      </form>

      <p className="mt-6 border-t pt-5 text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
