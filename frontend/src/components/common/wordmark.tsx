import { cn } from "@/lib/utils";

/** The five status colours, in pipeline order: Leela's mark. */
export function StatusStripe({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("flex h-1 gap-0.5", className)}>
      <span className="flex-1 rounded-full bg-status-backlog" />
      <span className="flex-1 rounded-full bg-status-todo" />
      <span className="flex-1 rounded-full bg-status-progress" />
      <span className="flex-1 rounded-full bg-status-review" />
      <span className="flex-1 rounded-full bg-status-done" />
    </span>
  );
}

export function Wordmark({
  className,
  size = "md",
}: {
  className?: string;
  size?: "md" | "lg";
}) {
  return (
    <span className={cn("inline-flex flex-col gap-1.5", className)}>
      <span
        className={cn(
          "font-display leading-none [font-stretch:125%] font-[750]",
          size === "lg" ? "text-4xl" : "text-xl",
        )}
      >
        Leela
      </span>
      <StatusStripe />
    </span>
  );
}
