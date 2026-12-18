"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { Wordmark } from "@/components/common/wordmark";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";

export function LoginForm({ redirectTo }: { redirectTo: string }) {
  const router = useRouter();
  const loginUser = useAuthStore((state) => state.loginUser);

  const [rollNo, setRollNo] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setLoading(true);
    setError(null);

    try {
      await loginUser({ roll_no: rollNo.trim(), password });
      router.replace(redirectTo);
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? "That roll number and password don't match. Check both and try again."
          : err instanceof ApiError && err.status === 403
            ? `${err.message}.`
            : "Couldn't reach the Leela server. Check your connection and try again.",
      );
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-sm">
      <Wordmark size="lg" />

      <p className="mt-5 text-muted-foreground">
        Projects and tickets for the UGV-DTU robotics team.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-10 space-y-5"
        aria-describedby={error ? "login-error" : undefined}
      >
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

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium">
            Password
          </label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        {error && (
          <p id="login-error" role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />}
          {loading ? "Signing in" : "Sign in"}
        </Button>
      </form>

      <p className="mt-8 text-sm text-muted-foreground">
        New to the team?{" "}
        <Link href="/register" className="font-medium text-foreground underline underline-offset-4 hover:text-signal-ink">
          Request an account
        </Link>
      </p>
    </div>
  );
}
