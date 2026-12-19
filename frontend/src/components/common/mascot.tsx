"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

export type MascotMood = "idle" | "shy" | "drive" | "cheer" | "sleep" | "lost";

/** How long each mood moves before settling on a still pose (blinking goes on). */
const MOVE_FOR: Record<MascotMood, number> = {
  idle: 8000,
  shy: 0,
  drive: Infinity,
  cheer: 5000,
  sleep: 12000,
  lost: 10000,
};

/**
 * Leela, the team rover as a little turtle: the logo's oval-eyed head on a
 * long neck, its leaf-topped shell, big and small wheel on a slotted arm,
 * and the ground swoosh. Black on light, white on dark.
 *
 * Moods: idle (breathes, blinks, tilts its head), shy (eyes shut, for the
 * password field), drive (wheels turn, for loading), cheer (a hop), sleep
 * (offline) and lost (404). Movement stops after a few seconds so it never
 * keeps the page repainting; reduced-motion users get a still pose.
 */
export function Mascot({
  mood = "idle",
  className,
  title,
}: {
  mood?: MascotMood;
  className?: string;
  title?: string;
}) {
  const [settledMood, setSettledMood] = useState<MascotMood | null>(null);
  const moving = settledMood !== mood && MOVE_FOR[mood] > 0;

  useEffect(() => {
    const ms = MOVE_FOR[mood];
    if (!Number.isFinite(ms) || ms <= 0) return;
    const timer = window.setTimeout(() => setSettledMood(mood), ms);
    return () => window.clearTimeout(timer);
  }, [mood]);

  return (
    <svg
      viewBox="0 -12 222 176"
      className={cn("leela-mascot w-44", className)}
      data-mood={mood}
      data-moving={moving ? "" : undefined}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <g className="m-speed">
        <path d="M6 96h22M0 112h26M10 128h16" stroke="var(--m-ink)" strokeWidth="4" strokeLinecap="round" opacity=".35"/>
      </g>
      <path className="m-ground" d="M18 146C52 160 124 161 200 150C130 157 62 158 18 146Z" fill="var(--m-ink)"/>
      <g className="m-rover">
        <g className="m-body">
          <path d="M42 108C40 66 72 40 112 40C150 40 178 64 178 106Z" fill="var(--m-ink)"/>
          <path d="M60 62C86 44 136 42 166 68C134 57 92 56 60 62Z" fill="var(--m-paper)"/>
          <path d="M52 98C54 80 62 70 74 62M168 96C166 82 160 74 152 68" fill="none" stroke="var(--m-paper)" strokeWidth="4" strokeLinecap="round"/>
          <g className="m-head">
            <path d="M160 74C166 62 170 56 176 52" fill="none" stroke="var(--m-ink)" strokeWidth="15" strokeLinecap="round"/>
            <ellipse cx="186" cy="38" rx="25" ry="21" fill="var(--m-ink)"/>
            <g className="m-eyes-open">
              <g className="m-blink">
                <ellipse cx="179" cy="34" rx="6.5" ry="8.5" fill="var(--m-paper)"/>
                <ellipse cx="195" cy="35" rx="5.8" ry="7.8" fill="var(--m-paper)"/>
                <g className="m-pupils">
                  <circle cx="180.5" cy="36" r="3.6" fill="var(--m-ink)"/>
                  <circle cx="196.2" cy="37" r="3.3" fill="var(--m-ink)"/>
                  <circle cx="181.8" cy="33.6" r="1.3" fill="var(--m-paper)"/>
                  <circle cx="197.4" cy="34.7" r="1.2" fill="var(--m-paper)"/>
                </g>
              </g>
            </g>
            <g className="m-eyes-closed" fill="none" stroke="var(--m-paper)" strokeWidth="3.2" strokeLinecap="round">
              <path d="M173 36q6-6 12 0M190 37q5.5-5.5 11 0"/>
            </g>
            <path className="m-smile" d="M181 47q6 5 12 0" fill="none" stroke="var(--m-paper)" strokeWidth="2.8" strokeLinecap="round"/>
            <ellipse cx="171" cy="45" rx="4.5" ry="3" fill="var(--m-paper)" opacity=".35"/>
            <ellipse cx="203" cy="46" rx="3.5" ry="2.6" fill="var(--m-paper)" opacity=".35"/>
          </g>
        </g>
        <g className="m-wheel m-wheel-big">
          <circle cx="78" cy="120" r="30" fill="var(--m-ink)" stroke="var(--m-paper)" strokeWidth="5"/>
          <circle cx="78" cy="120" r="13" fill="var(--m-paper)"/>
          <circle cx="78" cy="120" r="5.5" fill="var(--m-ink)"/>
          <circle cx="78" cy="98.5" r="3" fill="var(--m-paper)"/><circle cx="96.6" cy="130.7" r="3" fill="var(--m-paper)"/><circle cx="59.4" cy="130.7" r="3" fill="var(--m-paper)"/>
        </g>
        <g className="m-wheel m-wheel-small">
          <circle cx="150" cy="128" r="20" fill="var(--m-ink)" stroke="var(--m-paper)" strokeWidth="5"/>
          <circle cx="150" cy="128" r="8.5" fill="var(--m-paper)"/>
          <circle cx="150" cy="128" r="3.6" fill="var(--m-ink)"/>
          <circle cx="150" cy="113.5" r="2.2" fill="var(--m-paper)"/><circle cx="162.6" cy="135.2" r="2.2" fill="var(--m-paper)"/><circle cx="137.4" cy="135.2" r="2.2" fill="var(--m-paper)"/>
        </g>
        <path d="M78 120L150 128" stroke="var(--m-paper)" strokeWidth="17" strokeLinecap="round"/>
        <path d="M78 120L150 128" stroke="var(--m-ink)" strokeWidth="12" strokeLinecap="round"/>
        <path d="M84 121L143 127.5" stroke="var(--m-paper)" strokeWidth="3.5" strokeLinecap="round"/>
      </g>
      <g className="m-extra m-zzz" fill="var(--m-ink)" fontFamily="system-ui,sans-serif" fontWeight="700">
        <text x="196" y="10" fontSize="18">z</text><text x="206" y="-4" fontSize="12">z</text>
      </g>
      <g className="m-extra m-question" fill="var(--m-ink)" fontFamily="system-ui,sans-serif" fontWeight="800">
        <text x="203" y="8" fontSize="22">?</text>
      </g>
      <g className="m-extra m-sparkles" fill="var(--m-ink)">
        <path d="M30 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M150 4l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>
      </g>
    </svg>
  );
}
