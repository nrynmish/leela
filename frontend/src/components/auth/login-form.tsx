"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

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

  // The API sleeps when nobody has used it for a while and takes a couple
  // of seconds to wake. Wake it while the person types, not after.
  useEffect(() => {
    fetch("/api/health", { cache: "no-store" }).catch(() => undefined);
  }, []);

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
    <div>
      <h1 className="text-center text-base font-semibold">Sign in to continue</h1>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-4"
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
          <div className="flex items-baseline justify-between">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-sm text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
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

        <Button type="submit" className="h-10 w-full" disabled={loading}>
          {loading && <Loader2 className="animate-spin" />}
          {loading ? "Signing in" : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 border-t pt-5 text-center text-sm text-muted-foreground">
        New to the team?{" "}
        <Link href="/register" className="font-medium text-primary hover:underline">
          Request an account
        </Link>
      </p>
    </div>
  );
}
