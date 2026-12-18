"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

import { ThemeToggle } from "@/components/common/theme-toggle";
import { UserAvatar } from "@/components/common/user-avatar";
import { Wordmark } from "@/components/common/wordmark";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

import {
  type NavItem,
  isActive,
  primaryNavigation,
  secondaryNavigation,
  visibleTo,
} from "./navigation";

function NavLink({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  onNavigate?: () => void;
}) {
  const active = isActive(pathname, item.href);
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "bg-card font-medium text-foreground shadow-xs ring-1 ring-border"
          : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
      )}
    >
      {active && (
        <span className="absolute inset-y-2 -left-3 w-0.5 rounded-full bg-signal" />
      )}
      <Icon className="size-4" />
      {item.title}
    </Link>
  );
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  async function handleSignOut() {
    await logout();
    router.replace("/login");
  }

  return (
    <div className="flex h-full flex-col">
      <div className="px-6 pt-7 pb-8">
        <Link href="/dashboard" onClick={onNavigate} aria-label="Leela overview">
          <Wordmark />
        </Link>
        <p className="mt-3 text-xs text-muted-foreground">UGV-DTU</p>
      </div>

      <nav aria-label="Main" className="flex flex-1 flex-col gap-6 px-3">
        <div className="flex flex-col gap-0.5">
          {primaryNavigation.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ))}
        </div>

        <div className="flex flex-col gap-0.5">
          {visibleTo(secondaryNavigation, user?.role).map((item) => (
            <NavLink
              key={item.href}
              item={item}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </nav>

      {user && (
        <div className="flex items-center gap-3 border-t px-4 py-4">
          <UserAvatar name={user.full_name} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-medium">{user.full_name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {ROLE_LABEL[user.role]}, {user.department}
            </p>
          </div>
          <ThemeToggle />
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={handleSignOut}
            aria-label="Sign out"
          >
            <LogOut />
          </Button>
        </div>
      )}
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r bg-sidebar lg:block">
      <SidebarContent />
    </aside>
  );
}
