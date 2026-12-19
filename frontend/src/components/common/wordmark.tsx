import { ROVER_PATH, ROVER_SMILE } from "@/components/common/rover-path";
import { cn } from "@/lib/utils";

/**
 * The Leela mark: the team's turtle-rover logo, white on a black disc,
 * with the mascot's smile. Same drawing as the app icon.
 */
export function LeelaMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="80 85 1400 1400"
      className={cn("size-8 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <circle cx="780" cy="785" r="700" fill="#000" />
      <path d={ROVER_PATH} fill="#fff" fillRule="evenodd" />
      <path d={ROVER_SMILE} fill="none" stroke="#000" strokeWidth="14" strokeLinecap="round" />
    </svg>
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
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LeelaMark className={size === "lg" ? "size-11" : "size-7"} />
      <span
        className={cn(
          "font-semibold tracking-tight",
          size === "lg" ? "text-3xl" : "text-[17px]",
        )}
      >
        Leela
      </span>
    </span>
  );
}
