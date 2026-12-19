import { cn } from "@/lib/utils";

/**
 * The Leela mark: the mascot, white on a black disc. Same drawing as the
 * favicon and app icons.
 */
export function LeelaMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="-11 -36 250 250"
      className={cn("size-8 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <circle cx="114" cy="89" r="125" fill="#000" />
      <path d="M18 146C52 160 124 161 200 150C130 157 62 158 18 146Z" fill="#fff" />
      <path d="M42 108C40 66 72 40 112 40C150 40 178 64 178 106Z" fill="#fff" />
      <path d="M60 62C86 44 136 42 166 68C134 57 92 56 60 62Z" fill="#000" />
      <path d="M52 98C54 80 62 70 74 62M168 96C166 82 160 74 152 68" fill="none" stroke="#000" strokeWidth="4" strokeLinecap="round" />
      <path d="M160 74C166 62 170 56 176 52" fill="none" stroke="#fff" strokeWidth="15" strokeLinecap="round" />
      <ellipse cx="186" cy="38" rx="25" ry="21" fill="#fff" />
      <ellipse cx="179" cy="34" rx="6.5" ry="8.5" fill="#000" />
      <ellipse cx="195" cy="35" rx="5.8" ry="7.8" fill="#000" />
      <circle cx="180.5" cy="36" r="3.6" fill="#fff" />
      <circle cx="196.2" cy="37" r="3.3" fill="#fff" />
      <circle cx="181.8" cy="33.6" r="1.3" fill="#000" />
      <circle cx="197.4" cy="34.7" r="1.2" fill="#000" />
      <path d="M181 47q6 5 12 0" fill="none" stroke="#000" strokeWidth="2.8" strokeLinecap="round" />
      <ellipse cx="171" cy="45" rx="4.5" ry="3" fill="#000" opacity=".35" />
      <ellipse cx="203" cy="46" rx="3.5" ry="2.6" fill="#000" opacity=".35" />
      <circle cx="78" cy="120" r="30" fill="#fff" stroke="#000" strokeWidth="5" />
      <circle cx="78" cy="120" r="13" fill="#000" />
      <circle cx="78" cy="120" r="5.5" fill="#fff" />
      <circle cx="78" cy="98.5" r="3" fill="#000" />
      <circle cx="96.6" cy="130.7" r="3" fill="#000" />
      <circle cx="59.4" cy="130.7" r="3" fill="#000" />
      <circle cx="150" cy="128" r="20" fill="#fff" stroke="#000" strokeWidth="5" />
      <circle cx="150" cy="128" r="8.5" fill="#000" />
      <circle cx="150" cy="128" r="3.6" fill="#fff" />
      <circle cx="150" cy="113.5" r="2.2" fill="#000" />
      <circle cx="162.6" cy="135.2" r="2.2" fill="#000" />
      <circle cx="137.4" cy="135.2" r="2.2" fill="#000" />
      <path d="M78 120L150 128" stroke="#000" strokeWidth="17" strokeLinecap="round" />
      <path d="M78 120L150 128" stroke="#fff" strokeWidth="12" strokeLinecap="round" />
      <path d="M84 121L143 127.5" stroke="#000" strokeWidth="3.5" strokeLinecap="round" />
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
