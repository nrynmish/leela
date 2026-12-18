import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

// Each person keeps one colour everywhere, picked from their name.
const AVATAR_COLOURS = [
  "bg-[#1f5fd6]",
  "bg-[#1f845a]",
  "bg-[#7458d1]",
  "bg-[#c25100]",
  "bg-[#ae2e24]",
  "bg-[#206a83]",
  "bg-[#943d73]",
  "bg-[#5b7f24]",
];

function colourFor(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return AVATAR_COLOURS[hash % AVATAR_COLOURS.length];
}

export function UserAvatar({
  name,
  size = "md",
  className,
}: {
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      title={name}
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        colourFor(name),
        size === "xs" && "size-4 text-[8px]",
        size === "sm" && "size-6 text-[10px]",
        size === "md" && "size-8 text-xs",
        size === "lg" && "size-16 text-xl",
        className,
      )}
    >
      {initials(name) || "?"}
    </span>
  );
}
