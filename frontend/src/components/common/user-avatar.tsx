"use client";

import { useState } from "react";

import { initials } from "@/lib/format";
import { useAvatarVersion } from "@/lib/use-workspace";
import { avatarUrl } from "@/lib/users";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store/auth-store";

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

/**
 * A person's photo, or their initials on their colour. Pass `userId` and
 * the photo is found from the shared people list (your own from your
 * session, so a new photo shows at once).
 */
export function UserAvatar({
  name,
  userId,
  size = "md",
  className,
}: {
  name: string;
  userId?: number;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const shared = useAvatarVersion(userId);
  const own = useAuthStore((state) =>
    userId !== undefined && state.user?.id === userId ? state.user.avatar_version : undefined,
  );
  const version = own !== undefined ? own : shared;
  const [failed, setFailed] = useState<string | null>(null);
  const src = userId !== undefined && version ? avatarUrl(userId, version) : null;
  const showPhoto = src !== null && failed !== src;

  return (
    <span
      title={name}
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-white",
        !showPhoto && colourFor(name),
        size === "xs" && "size-4 text-[8px]",
        size === "sm" && "size-6 text-[10px]",
        size === "md" && "size-8 text-xs",
        size === "lg" && "size-16 text-xl",
        size === "xl" && "size-24 text-3xl",
        className,
      )}
    >
      {showPhoto ? (
        // eslint-disable-next-line @next/next/no-img-element -- small, already-sized photo from our API
        <img
          src={src}
          alt=""
          className="size-full object-cover"
          loading="lazy"
          decoding="async"
          onError={() => setFailed(src)}
        />
      ) : (
        initials(name) || "?"
      )}
    </span>
  );
}
