import type { HTMLAttributes } from "react";

import { cn } from "./cn";

type BadgeVariant =
  | "neutral"
  | "accent"
  | "gold"
  | "success"
  | "warning"
  | "danger";

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "border-border bg-surface-muted text-muted",
  accent: "border-accent/20 bg-accent-soft text-accent-ink",
  gold: "border-gold/20 bg-gold-soft text-gold-ink",
  success: "border-success/20 bg-success-soft text-success-ink",
  warning: "border-warning/20 bg-warning-soft text-warning-ink",
  danger: "border-danger/20 bg-danger-soft text-danger-ink",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
}

export function Badge({
  className,
  variant = "neutral",
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap",
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {dot ? (
        <span className="size-1.5 rounded-full bg-current opacity-80" aria-hidden />
      ) : null}
      {children}
    </span>
  );
}
