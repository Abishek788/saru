"use client";

import { LoaderCircle } from "lucide-react";
import { motion, type HTMLMotionProps, useReducedMotion } from "framer-motion";
import { forwardRef, type ReactNode } from "react";

import { cn } from "./cn";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border-accent bg-accent text-white shadow-[0_8px_20px_color-mix(in_srgb,var(--accent)_20%,transparent)] hover:border-accent-hover hover:bg-accent-hover dark:text-[#1b120b]",
  secondary:
    "border-border-strong bg-surface-raised text-foreground shadow-sm hover:border-accent/40 hover:bg-surface-muted",
  ghost:
    "border-transparent bg-transparent text-muted hover:bg-surface-muted hover:text-foreground",
  danger:
    "border-danger/30 bg-danger-soft text-danger hover:border-danger/50",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3.5 text-sm",
  md: "min-h-11 px-4.5 text-sm",
  lg: "min-h-12 px-5.5 text-[0.95rem]",
  icon: "size-11 p-0",
};

export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  children?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = "primary",
    size = "md",
    loading = false,
    disabled,
    leftIcon,
    rightIcon,
    children,
    type = "button",
    ...props
  },
  ref,
) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      whileHover={reduceMotion || disabled || loading ? undefined : { y: -1 }}
      whileTap={reduceMotion || disabled || loading ? undefined : { scale: 0.985 }}
      transition={{ type: "spring", stiffness: 460, damping: 28 }}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl border font-semibold whitespace-nowrap transition-[color,background-color,border-color,box-shadow,opacity] duration-200 disabled:pointer-events-none disabled:opacity-50",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      {children}
      {!loading ? rightIcon : null}
    </motion.button>
  );
});
