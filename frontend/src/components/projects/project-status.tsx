import type { ProjectStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const STYLE: Record<ProjectStatus, { label: string; className: string }> = {
  active: { label: "Active", className: "border-foreground/20 text-foreground" },
  paused: { label: "Paused", className: "border-dashed text-muted-foreground" },
  done: { label: "Completed", className: "border-status-done/40 text-status-done" },
};

export function ProjectStatusTag({ status }: { status: ProjectStatus }) {
  const { label, className } = STYLE[status];

  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-sm border px-1.5 text-xs font-medium",
        className,
      )}
    >
      {label}
    </span>
  );
}
