"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { getProjects } from "@/lib/projects";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

import {
  type NavItem,
  isActive,
  primaryNavigation,
  secondaryNavigation,
  visibleTo,
} from "./navigation";

function itemClass(active: boolean) {
  return cn(
    "relative flex h-8 items-center gap-2.5 rounded-[3px] px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
    active
      ? "bg-accent font-medium text-accent-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r-sm before:bg-primary"
      : "text-foreground/85 hover:bg-muted",
  );
}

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
      className={itemClass(active)}
    >
      <Icon className={cn("size-4", active ? "text-primary" : "text-muted-foreground")} />
      {item.title}
    </Link>
  );
}

/** Square project avatar, coloured by id, like a project icon. */
export function ProjectIcon({ project, className }: { project: Pick<Project, "id" | "name">; className?: string }) {
  const colours = ["#1f5fd6", "#1f845a", "#7458d1", "#c25100", "#206a83", "#943d73"];
  return (
    <span
      aria-hidden
      className={cn("inline-flex size-5 shrink-0 items-center justify-center rounded-[3px] text-[10px] font-bold text-white", className)}
      style={{ background: colours[project.id % colours.length] }}
    >
      {project.name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);
  const [projects, setProjects] = useState<Project[]>([]);

  useEffect(() => {
    let cancelled = false;
    getProjects().then(
      (list) => !cancelled && setProjects(list),
      () => undefined,
    );
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <nav aria-label="Main" className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-4">
      <div className="flex flex-col gap-px">
        {primaryNavigation.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
        ))}
      </div>

      {projects.length > 0 && (
        <div className="flex flex-col gap-px">
          <h2 className="px-2 pb-1.5 text-xs font-semibold text-muted-foreground">Projects</h2>
          {projects
            .filter((p) => p.status !== "done")
            .slice(0, 8)
            .map((project) => {
              const href = `/projects/${project.id}`;
              return (
                <Link
                  key={project.id}
                  href={href}
                  onClick={onNavigate}
                  aria-current={pathname === href ? "page" : undefined}
                  className={itemClass(pathname === href)}
                >
                  <ProjectIcon project={project} />
                  <span className="truncate">{project.name}</span>
                </Link>
              );
            })}
        </div>
      )}

      <div className="mt-auto flex flex-col gap-px border-t pt-3">
        {visibleTo(secondaryNavigation, user?.role).map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} onNavigate={onNavigate} />
        ))}
      </div>
    </nav>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-60 shrink-0 border-r bg-sidebar lg:block">
      <SidebarContent />
    </aside>
  );
}
