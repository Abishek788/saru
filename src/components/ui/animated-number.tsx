"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { useEffect, useMemo } from "react";

import { cn } from "./cn";

export interface AnimatedNumberProps {
  value: number;
  format?: (value: number) => string;
  className?: string;
  prefix?: string;
  suffix?: string;
  locale?: string;
  formatOptions?: Intl.NumberFormatOptions;
  "aria-label"?: string;
}

export function AnimatedNumber({
  value,
  format,
  className,
  prefix = "",
  suffix = "",
  locale = "en-US",
  formatOptions,
  "aria-label": ariaLabel,
}: AnimatedNumberProps) {
  const reduceMotion = useReducedMotion();
  const target = Number.isFinite(value) ? value : 0;
  const motionValue = useMotionValue(reduceMotion ? target : 0);
  const spring = useSpring(motionValue, {
    stiffness: 95,
    damping: 24,
    mass: 0.75,
  });
  const formatter = useMemo(
    () => new Intl.NumberFormat(locale, formatOptions),
    [locale, formatOptions],
  );
  const formatValue = useMemo(
    () => format ?? ((latest: number) => formatter.format(latest)),
    [format, formatter],
  );
  const displayValue = useTransform(spring, (latest) =>
    formatValue(latest),
  );

  useEffect(() => {
    if (reduceMotion) {
      motionValue.jump(target);
      return;
    }
    motionValue.set(target);
  }, [motionValue, reduceMotion, target]);

  return (
    <span
      className={cn("tabular-nums", className)}
      aria-label={ariaLabel ?? `${prefix}${formatValue(target)}${suffix}`}
    >
      {prefix}
      <motion.span aria-hidden="true">{displayValue}</motion.span>
      {suffix}
    </span>
  );
}

export interface AnimatedMoneyProps
  extends Omit<AnimatedNumberProps, "prefix" | "formatOptions"> {
  currency?: string;
  maximumFractionDigits?: number;
}

export function AnimatedMoney({
  currency = "USD",
  maximumFractionDigits = 0,
  ...props
}: AnimatedMoneyProps) {
  return (
    <AnimatedNumber
      {...props}
      formatOptions={{
        style: "currency",
        currency,
        maximumFractionDigits,
      }}
    />
  );
}
