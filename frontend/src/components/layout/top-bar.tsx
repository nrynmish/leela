"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, Plus, Search, Settings, UserRound } from "lucide-react";

import { ThemeToggle } from "@/components/common/theme-toggle";
import { UserAvatar } from "@/components/common/user-avatar";
import { Wordmark } from "@/components/common/wordmark";
import { InstallButton } from "@/components/pwa/install-button";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ROLE_LABEL, can } from "@/lib/rbac";
import { useAuthStore } from "@/store/auth-store";

export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [query, setQuery] = useState("");

  function search(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/tickets?q=${encodeURIComponent(q)}` : "/tickets");
  }

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b bg-background px-3 sm:gap-3 sm:px-4">
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onOpenMenu}
        aria-label="Open menu"
        className="lg:hidden"
      >
        <Menu />
      </Button>
      <Link
        href="/dashboard"
        aria-label="Leela, your work"
        className="rounded-[3px] px-1 py-1 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring lg:w-[13.5rem]"
      >
        <Wordmark />
      </Link>

      <form onSubmit={search} role="search" className="mx-auto hidden w-full max-w-xl md:block">
        <label className="relative block">
          <span className="sr-only">Search tickets</span>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tickets"
            className="h-8 w-full rounded-[3px] border border-input bg-background pr-3 pl-8 text-base outline-none pointer-fine:text-sm placeholder:text-muted-foreground hover:bg-muted/50 focus:border-ring focus:ring-1 focus:ring-ring"
          />
        </label>
      </form>

      {can(user, "ticket:create") && (
        <Button size="sm" onClick={() => router.push("/tickets?create=1")} className="ml-auto md:ml-0">
          <Plus />
          Create
        </Button>
      )}

      <div className="ml-auto flex items-center gap-1 md:ml-0">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => router.push("/tickets")}
          aria-label="Search tickets"
          className="md:hidden"
        >
          <Search />
        </Button>
        <InstallButton />
        <ThemeToggle />
        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger
              aria-label="Your account"
              className="rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <UserAvatar name={user.full_name} userId={user.id} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <div className="flex items-center gap-3 px-2 py-2">
                <UserAvatar name={user.full_name} userId={user.id} />
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-medium">{user.full_name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {ROLE_LABEL[user.role]}, {user.department}
                  </p>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => router.push("/profile")}>
                <UserRound />
                Profile
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => router.push("/settings")}>
                <Settings />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={async () => {
                  await logout();
                  router.replace("/login");
                }}
              >
                <LogOut />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  );
}
