import { daysUntil, formatDate } from "@/lib/format";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Deadline({
  project,
  className,
}: {
  project: Pick<Project, "deadline" | "status">;
  className?: string;
}) {
  if (!project.deadline) {
    return (
      <span className={cn("text-xs text-muted-foreground", className)}>
        No deadline
      </span>
    );
  }

  const days = daysUntil(project.deadline);
  const live = project.status !== "done";
  const overdue = live && days < 0;
  const soon = live && days >= 0 && days <= 7;

  return (
    <span
      className={cn(
        "text-xs tabular-nums",
        overdue || soon ? "font-medium text-signal-ink" : "text-muted-foreground",
        className,
      )}
    >
      {overdue
        ? `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} overdue`
        : soon
          ? days === 0
            ? "Due today"
            : `Due in ${days} ${days === 1 ? "day" : "days"}`
          : `Due ${formatDate(project.deadline)}`}
    </span>
  );
}
