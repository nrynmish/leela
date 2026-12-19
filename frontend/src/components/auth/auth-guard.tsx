"use client";

import { LeelaMark } from "@/components/common/wordmark";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

import { AuthFrame } from "@/components/auth/auth-frame";
import { PasswordForm } from "@/components/auth/password-form";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/auth-store";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const mustChange = useAuthStore((state) => state.user?.must_change_password);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div
        className="flex min-h-screen items-center justify-center"
        aria-busy="true"
      >
        <LeelaMark className="size-10 animate-pulse" title="Loading Leela" />
      </div>
    );
  }

  // Signed in with a temporary password from an admin: nothing else works
  // until they choose their own (the API refuses too).
  if (mustChange) {
    return (
      <AuthFrame>
        <h1 className="text-center text-base font-semibold">Choose a new password</h1>
        <p className="mt-2 mb-6 text-center text-sm text-muted-foreground">
          You signed in with a temporary password. Pick your own to continue.
        </p>
        <PasswordForm
          askCurrent={false}
          submitLabel="Save and continue"
          className="space-y-4 [&_button[type=submit]]:h-10 [&_button[type=submit]]:w-full"
        />
        <Button variant="link" className="mt-4 w-full" onClick={() => logout()}>
          Sign out
        </Button>
      </AuthFrame>
    );
  }

  return <>{children}</>;
}
