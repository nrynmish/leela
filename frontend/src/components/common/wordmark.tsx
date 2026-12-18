import { cn } from "@/lib/utils";

/**
 * The Leela mark: the team rover drawn as an L. A chassis bent into the
 * letter, the turtle head with its two oval eyes on top, and the big
 * rear and small front wheel from the UGV-DTU logo.
 */
export function LeelaMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={cn("size-8 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <rect width="64" height="64" rx="14" fill="#1f5fd6" />
      <g transform="translate(0.5 1.5)">
        <path d="M22 20v20h20" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="13" y="8" width="22" height="13" rx="6.5" fill="#fff" />
        <ellipse cx="25" cy="14.5" rx="1.9" ry="3" fill="#1f5fd6" />
        <ellipse cx="30.5" cy="14.5" rx="1.8" ry="2.8" fill="#1f5fd6" />
        <circle cx="24" cy="44" r="9" fill="#fff" />
        <circle cx="24" cy="44" r="3.2" fill="#1f5fd6" />
        <circle cx="46" cy="45" r="6" fill="#fff" />
        <circle cx="46" cy="45" r="2.2" fill="#1f5fd6" />
      </g>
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
