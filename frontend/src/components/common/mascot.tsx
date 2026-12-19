import { ROVER_PATH, ROVER_SMILE } from "@/components/common/rover-path";
import { cn } from "@/lib/utils";

/**
 * Leela's mascot: the team's turtle-rover logo, traced, with pupils and a
 * smile. Black on light, white on dark.
 */
export function Mascot({
  className,
  title,
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="270 300 1030 975"
      className={cn("w-44 text-black dark:text-white", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <g fill="currentColor">
        <path
          fillRule="evenodd"
          d={ROVER_PATH}
        />
        <circle cx="1200" cy="371" r="12" />
        <circle cx="1253" cy="373" r="10" />
      </g>
      <path
        d={ROVER_SMILE}
        fill="none"
        className="stroke-background"
        strokeWidth="9"
        strokeLinecap="round"
      />
    </svg>
  );
}
