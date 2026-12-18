import { cn } from "@/lib/utils";

/**
 * Leela's mascot: the team's turtle rover, with a ticket stuck to its
 * shell. Line colour flips in dark mode so the drawing stays readable.
 */
export function Mascot({ className, title }: { className?: string; title?: string }) {
  const ink = "fill-[#1b2333] stroke-[#1b2333] dark:fill-[#c7d1db] dark:stroke-[#c7d1db]";
  const paper = "fill-white dark:fill-[#22272b]";

  return (
    <svg
      viewBox="0 0 220 170"
      className={cn("w-44", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <path d="M18 150c40 14 120 12 180-2" fill="none" className="stroke-border" strokeWidth="6" strokeLinecap="round" />
      <path d="M150 40l8-22" className={ink} strokeWidth="4" strokeLinecap="round" />
      <circle cx="159" cy="16" r="6" fill="#ffc233" className={cn(ink, "fill-[#ffc233] dark:fill-[#ffc233]")} strokeWidth="3" />
      <path
        d="M36 104c0-40 30-66 70-66 30 0 52 14 62 38l-8 28z"
        className={cn(ink, "fill-[#1f5fd6] dark:fill-[#1f5fd6]")}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M58 92c4-22 22-38 46-40" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".9" />
      <rect x="34" y="98" width="140" height="16" rx="8" className={ink} strokeWidth="0" />
      <path d="M160 82c4-14 8-22 14-26" fill="none" className={ink} strokeWidth="9" strokeLinecap="round" />
      <path
        d="M166 50c8-10 30-14 38-4 6 8 0 20-12 20h-14c-8 0-12-6-12-16z"
        className={cn(ink, paper)}
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <ellipse cx="184" cy="53" rx="3.4" ry="5.6" className={ink} strokeWidth="0" />
      <ellipse cx="196" cy="53" rx="3.2" ry="5.2" className={ink} strokeWidth="0" />
      <circle cx="185" cy="51" r="1.2" className={paper} />
      <circle cx="197" cy="51" r="1.1" className={paper} />
      <circle cx="72" cy="122" r="28" className={ink} strokeWidth="0" />
      <circle cx="72" cy="122" r="17" className={paper} />
      <circle cx="72" cy="122" r="6" className={ink} strokeWidth="0" />
      <circle cx="148" cy="128" r="20" className={ink} strokeWidth="0" />
      <circle cx="148" cy="128" r="11" className={paper} />
      <circle cx="148" cy="128" r="4" className={ink} strokeWidth="0" />
      <g transform="rotate(-8 112 72)">
        <rect x="100" y="62" width="28" height="18" rx="3" className={cn(ink, "fill-[#ffc233] dark:fill-[#ffc233]")} strokeWidth="3" />
        <path d="M106 69h16M106 74h10" fill="none" className={cn(ink, "fill-none dark:fill-none")} strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </svg>
  );
}
