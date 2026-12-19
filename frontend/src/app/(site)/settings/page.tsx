"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { LogOut, Monitor, Moon, Sun } from "lucide-react";

import { PasswordForm } from "@/components/auth/password-form";
import { PageHeader } from "@/components/common/page-header";
import { Section } from "@/components/common/section";
import { InstallPanel } from "@/components/pwa/install-button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

const THEMES = [
  { value: "system", label: "Match device", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

const subscribe = () => () => {};

export default function SettingsPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const logout = useAuthStore((state) => state.logout);

  async function signOut(everywhere: boolean) {
    await logout({ everywhere });
    router.replace("/login");
  }

  // The stored theme is only known in the browser.
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Preferences for this browser."
      />

      <div className="max-w-2xl space-y-10">
        <Section title="Appearance">
          <div role="radiogroup" aria-label="Theme" className="grid gap-2 sm:grid-cols-3">
            {THEMES.map((option) => {
              const Icon = option.icon;
              const selected = mounted && theme === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTheme(option.value)}
                  className={cn(
                    "flex items-center gap-3 rounded-[4px] border bg-card px-4 py-3 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected ? "border-primary bg-accent font-medium text-accent-foreground ring-1 ring-primary" : "hover:bg-muted",
                  )}
                >
                  <Icon className="size-4" />
                  {option.label}
                </button>
              );
            })}
          </div>
        </Section>

        <Section title="App">
          <InstallPanel />
        </Section>

        <Section title="Password">
          <PasswordSettings />
        </Section>

        <Section title="Sessions">
          <p className="mb-4 max-w-prose text-sm text-muted-foreground">
            Signing out ends your session in this browser. If you&apos;ve
            used Leela on a shared or lost device, sign out everywhere to end
            every session at once.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => signOut(false)}>
              <LogOut />
              Sign out
            </Button>
            <Button variant="destructive" onClick={() => signOut(true)}>
              Sign out everywhere
            </Button>
          </div>
        </Section>
      </div>
    </>
  );
}

function PasswordSettings() {
  const [saved, setSaved] = useState(false);

  return (
    <div className="max-w-sm">
      <p className="mb-4 text-sm text-muted-foreground">
        Changing it signs you out on your other devices.
      </p>
      <PasswordForm askCurrent submitLabel="Change password" onDone={() => setSaved(true)} />
      {saved && (
        <p role="status" className="mt-3 text-sm text-success">
          Password changed.
        </p>
      )}
    </div>
  );
}
