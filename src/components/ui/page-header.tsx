import type { HTMLAttributes, ReactNode } from "react";

import { cn } from "./cn";

export interface PageHeaderProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
  actions,
  children,
  className,
  ...props
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
      {...props}
    >
      <div className="max-w-3xl">
        {eyebrow ? (
          <div className="mb-2 text-xs font-semibold tracking-[0.12em] text-accent-ink uppercase">
            {eyebrow}
          </div>
        ) : null}
        <h1 className="text-balance text-3xl font-semibold tracking-[-0.04em] text-foreground sm:text-[2.35rem] sm:leading-[1.12]">
          {title}
        </h1>
        {description ? (
          <div className="mt-2.5 max-w-2xl text-sm leading-6 text-muted sm:text-base sm:leading-7">
            {description}
          </div>
        ) : null}
        {children}
      </div>
      {actions || action ? (
        <div className="shrink-0">{actions ?? action}</div>
      ) : null}
    </header>
  );
}
