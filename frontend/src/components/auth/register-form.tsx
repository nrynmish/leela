"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

import { Field, FormError, OptionSelect } from "@/components/common/form-field";
import { Wordmark } from "@/components/common/wordmark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError, messageFrom } from "@/lib/api";
import { register } from "@/lib/auth";
import { DEPARTMENTS } from "@/lib/users";

const TEAM_OPTIONS = DEPARTMENTS.map((team) => ({ value: team, label: team }));

export function RegisterForm() {
  const [fullName, setFullName] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [email, setEmail] = useState("");
  const [team, setTeam] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentFor, setSentFor] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!team) {
      setError("Choose the team you work with.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const user = await register({
        full_name: fullName.trim(),
        roll_no: rollNo.trim(),
        email: email.trim(),
        department: team,
        password,
      });
      setSentFor(user.full_name);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 422
          ? "Check the email address and fill in every field."
          : messageFrom(err, "Couldn't reach the Leela server. Try again."),
      );
      setLoading(false);
    }
  }

  if (sentFor) {
    return (
      <div className="w-full max-w-sm">
        <Wordmark size="lg" />
        <h1 className="mt-10 font-display text-2xl">Request sent</h1>
        <p className="mt-3 text-muted-foreground">
          Thanks, {sentFor.split(" ")[0]}. An admin will review your request.
          Once it&apos;s approved, sign in with your roll number and password.
        </p>
        <Button render={<Link href="/login" />} nativeButton={false} size="lg" className="mt-8 w-full">
          Go to sign in
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-sm">
      <Wordmark size="lg" />

      <h1 className="mt-8 font-display text-2xl">Request an account</h1>
      <p className="mt-2 text-muted-foreground">
        An admin approves every new account before it can sign in.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <Field label="Full name">
          {(id) => (
            <Input id={id} autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} required maxLength={255} autoFocus />
          )}
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Roll number">
            {(id) => (
              <Input id={id} autoComplete="username" placeholder="24/EN/038" value={rollNo} onChange={(e) => setRollNo(e.target.value)} required maxLength={50} />
            )}
          </Field>
          <Field label="Team">
            {(id) => (
              <OptionSelect id={id} value={team} onChange={setTeam} options={TEAM_OPTIONS} placeholder="Choose a team" />
            )}
          </Field>
        </div>

        <Field label="Email">
          {(id) => (
            <Input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          )}
        </Field>

        <Field label="Password" hint="At least 8 characters.">
          {(id) => (
            <Input id={id} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          )}
        </Field>

        <Field label="Confirm password">
          {(id) => (
            <Input id={id} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          )}
        </Field>

        <FormError message={error} />

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />}
          {loading ? "Sending request" : "Send request"}
        </Button>
      </form>

      <p className="mt-8 text-sm text-muted-foreground">
        Already approved?{" "}
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4 hover:text-signal-ink">
          Sign in
        </Link>
      </p>
    </div>
  );
}
