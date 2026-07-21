import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "./card";
import { cn } from "./cn";

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
  compact = false,
}: EmptyStateProps) {
  return (
    <Card
      variant="muted"
      className={cn(
        "flex flex-col items-center justify-center border-dashed px-6 text-center",
        compact ? "py-8" : "min-h-64 py-12",
        className,
      )}
    >
      <div className="mb-4 flex size-11 items-center justify-center rounded-2xl border border-border bg-surface text-muted shadow-sm">
        {icon ?? <Inbox className="size-5" aria-hidden="true" />}
      </div>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {description ? (
        <div className="mt-1.5 max-w-sm text-sm leading-6 text-muted">
          {description}
        </div>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </Card>
  );
}
