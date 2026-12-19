import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * The Leela mark: the mascot on a transparent background. Black on light,
 * white on dark (two PNGs, one shown per theme).
 */
export function LeelaMark({ className, title }: { className?: string; title?: string }) {
  const alt = title ?? "";
  return (
    <span className={cn("inline-flex shrink-0", className)} role={title ? "img" : undefined} aria-label={title}>
      <Image src="/brand/leela-logo-black.png" alt={alt} width={640} height={466} className="h-full w-auto dark:hidden" priority />
      <Image src="/brand/leela-logo-white.png" alt={alt} width={640} height={466} className="hidden h-full w-auto dark:block" priority />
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
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LeelaMark className={size === "lg" ? "h-11" : "h-7"} />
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
