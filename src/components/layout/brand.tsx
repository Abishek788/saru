import Link from "next/link";

import { cn } from "@/components/ui/cn";

export interface BrandProps {
  compact?: boolean;
  className?: string;
}

export function Brand({ compact = false, className }: BrandProps) {
  return (
    <Link
      href="/roadmap"
      className={cn(
        "inline-flex items-center gap-3 rounded-xl focus-visible:outline-offset-4",
        className,
      )}
      aria-label="Saru home"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[0.8rem] bg-accent text-accent-foreground shadow-[0_7px_18px_color-mix(in_srgb,var(--accent)_22%,transparent)]">
        <SaruMark />
      </span>
      {!compact ? (
        <span className="text-[1.15rem] font-semibold tracking-[-0.035em] text-foreground">
          Saru
        </span>
      ) : null}
    </Link>
  );
}

/** A compact house mark with a rising bird/wing, drawn as a native SVG. */
function SaruMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-[1.35rem]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 11.5 12 5l7.5 6.5v7a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-7Z" />
      <path d="M9.5 19.5v-4.2a2.5 2.5 0 0 1 5 0v4.2" />
      <path d="M13.8 7.4c1.8-1.7 4.1-1.9 5.7-1.1-1.1.3-1.8 1-2.2 1.9-.5 1.1-1.4 1.9-2.5 2.3" />
      <path d="M15.1 8.8h.1" />
    </svg>
  );
}
