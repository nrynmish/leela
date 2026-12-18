import {
  FolderKanban,
  LayoutGrid,
  Settings,
  SquareStack,
  UserRound,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

import type { UserRole } from "@/types/auth";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  /** Only these roles see the item. Everyone when omitted. */
  roles?: UserRole[];
};

export const primaryNavigation: NavItem[] = [
  { title: "Overview", href: "/dashboard", icon: LayoutGrid },
  { title: "Projects", href: "/projects", icon: FolderKanban },
  { title: "Tickets", href: "/tickets", icon: SquareStack },
];

export const secondaryNavigation: NavItem[] = [
  { title: "People", href: "/people", icon: UsersRound, roles: ["admin", "head"] },
  { title: "Profile", href: "/profile", icon: UserRound },
  { title: "Settings", href: "/settings", icon: Settings },
];

export function visibleTo(items: NavItem[], role: UserRole | undefined) {
  return items.filter((item) => !item.roles || (role && item.roles.includes(role)));
}

export function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
