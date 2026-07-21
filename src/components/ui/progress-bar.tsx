"use client";

import { motion, useReducedMotion } from "framer-motion";

import { cn } from "./cn";

type ProgressVariant = "accent" | "gold" | "success" | "warning" | "danger";

const fillClasses: Record<ProgressVariant, string> = {
  accent: "bg-accent",
  gold: "bg-gold",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
};

const sizeClasses = {
  sm: "h-1.5",
  md: "h-2.5",
  lg: "h-3.5",
};

export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showValue?: boolean;
  formatValue?: (percentage: number, value: number, max: number) => string;
  variant?: ProgressVariant;
  size?: keyof typeof sizeClasses;
  className?: string;
  trackClassName?: string;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  showValue = false,
  formatValue,
  variant = "accent",
  size = "md",
  className,
  trackClassName,
}: ProgressBarProps) {
  const reduceMotion = useReducedMotion();
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const safeValue = Number.isFinite(value) ? Math.max(0, value) : 0;
  const percentage = Math.min(100, (safeValue / safeMax) * 100);
  const valueLabel = formatValue
    ? formatValue(percentage, safeValue, safeMax)
    : `${Math.round(percentage)}%`;

  return (
    <div className={cn("w-full", className)}>
      {label || showValue ? (
        <div className="mb-2 flex items-center justify-between gap-4 text-sm">
          {label ? <span className="font-medium text-muted">{label}</span> : <span />}
          {showValue ? (
            <span className="tabular-nums font-semibold text-foreground">
              {valueLabel}
            </span>
          ) : null}
        </div>
      ) : null}
      <div
        className={cn(
          "relative w-full overflow-hidden rounded-full bg-surface-strong",
          sizeClasses[size],
          trackClassName,
        )}
        role="progressbar"
        aria-label={label ?? "Progress"}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={Math.min(safeValue, safeMax)}
        aria-valuetext={valueLabel}
      >
        <motion.div
          className={cn(
            "absolute inset-y-0 left-0 rounded-full",
            fillClasses[variant],
          )}
          initial={reduceMotion ? false : { width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { duration: 0.85, ease: [0.22, 1, 0.36, 1] }
          }
        />
      </div>
    </div>
  );
}
