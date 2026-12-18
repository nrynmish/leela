import type { Metadata } from "next";

import { AuthFrame } from "@/components/auth/auth-frame";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  // Only follow same-site paths after signing in.
  const redirectTo =
    next && next.startsWith("/") && !next.startsWith("//")
      ? next
      : "/dashboard";

  return (
    <AuthFrame>
      <LoginForm redirectTo={redirectTo} />
    </AuthFrame>
  );
}
