import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "./cn";

type CardVariant = "default" | "muted" | "accent" | "flat";

const variantClasses: Record<CardVariant, string> = {
  default: "border-border bg-surface shadow-[var(--shadow-card)]",
  muted: "border-border bg-surface-muted",
  accent:
    "border-accent/20 bg-[linear-gradient(145deg,var(--surface),var(--accent-soft))] shadow-[var(--shadow-card)]",
  flat: "border-transparent bg-transparent",
};

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  hover?: boolean;
}

export function Card({
  className,
  variant = "default",
  hover = false,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[1.125rem] border",
        variantClasses[variant],
        hover &&
          "transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-border-strong hover:shadow-[var(--shadow-card-hover)]",
        className,
      )}
      {...props}
    />
  );
}

export interface SectionCardProps extends Omit<CardProps, "title"> {
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  contentClassName?: string;
}

export function SectionCard({
  title,
  description,
  action,
  icon,
  children,
  className,
  contentClassName,
  ...props
}: SectionCardProps) {
  const hasHeader = title || description || action || icon;

  if (!hasHeader) {
    return (
      <Card className={className} {...props}>
        {children}
      </Card>
    );
  }

  return (
    <Card className={cn("overflow-hidden", className)} {...props}>
      <div className="flex flex-col gap-4 border-b border-border px-5 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="flex min-w-0 items-start gap-3.5">
          {icon ? (
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-ink">
              {icon}
            </span>
          ) : null}
          <div className="min-w-0">
            {title ? (
              <h2 className="text-base font-semibold tracking-[-0.015em] text-foreground sm:text-lg">
                {title}
              </h2>
            ) : null}
            {description ? (
              <div className="mt-1 text-sm leading-6 text-muted">
                {description}
              </div>
            ) : null}
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className={cn("p-5 sm:p-6", contentClassName)}>{children}</div>
    </Card>
  );
}
