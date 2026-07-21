"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Home, Sparkles, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";

import { Button } from "./button";

const particles = [
  { x: -162, y: -112, rotate: -45, color: "var(--accent)", delay: 0 },
  { x: -110, y: -174, rotate: 24, color: "var(--gold)", delay: 0.06 },
  { x: -48, y: -152, rotate: 70, color: "var(--success)", delay: 0.11 },
  { x: 58, y: -169, rotate: -20, color: "var(--accent)", delay: 0.04 },
  { x: 128, y: -135, rotate: 48, color: "var(--gold)", delay: 0.13 },
  { x: 175, y: -72, rotate: 80, color: "var(--success)", delay: 0.08 },
  { x: -184, y: -34, rotate: 18, color: "var(--gold)", delay: 0.15 },
  { x: 187, y: 14, rotate: -52, color: "var(--accent)", delay: 0.1 },
  { x: -144, y: 68, rotate: 65, color: "var(--success)", delay: 0.03 },
  { x: 145, y: 86, rotate: 15, color: "var(--gold)", delay: 0.17 },
];

export interface CelebrationOverlayProps {
  open?: boolean;
  isOpen?: boolean;
  eyebrow?: string;
  title?: ReactNode;
  message?: ReactNode;
  description?: ReactNode;
  metric?: ReactNode;
  children?: ReactNode;
  onClose?: () => void;
  onComplete?: () => void;
  duration?: number;
  actionLabel?: string;
}

export function CelebrationOverlay({
  open,
  isOpen,
  eyebrow = "Paycheck complete",
  title = "You moved your future forward.",
  message,
  description = "Your balances and roadmap have been updated.",
  metric,
  children,
  onClose,
  onComplete,
  duration = 2400,
  actionLabel = "Continue",
}: CelebrationOverlayProps) {
  const visible = isOpen ?? open ?? false;
  const reduceMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible || !onComplete) return;
    const timeout = window.setTimeout(onComplete, reduceMotion ? 100 : duration);
    return () => window.clearTimeout(timeout);
  }, [duration, onComplete, reduceMotion, visible]);

  useEffect(() => {
    if (!visible) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose?.();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [onClose, visible]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--overlay)] p-5 backdrop-blur-[3px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="celebration-title"
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            className="relative w-full max-w-md overflow-hidden rounded-[1.5rem] border border-border bg-surface-raised p-7 text-center shadow-[var(--shadow-float)] sm:p-9"
            initial={reduceMotion ? false : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ type: "spring", stiffness: 280, damping: 25 }}
          >
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                className="absolute top-4 right-4 flex size-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
                aria-label="Close celebration"
              >
                <X className="size-4.5" aria-hidden="true" />
              </button>
            ) : null}

            {!reduceMotion
              ? particles.map((particle, index) => (
                  <motion.span
                    key={index}
                    className="pointer-events-none absolute top-[42%] left-1/2 h-2.5 w-1 rounded-full"
                    style={{ backgroundColor: particle.color }}
                    initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
                    animate={{
                      x: particle.x,
                      y: particle.y,
                      opacity: [0, 1, 1, 0],
                      rotate: particle.rotate,
                    }}
                    transition={{
                      duration: 1.05,
                      delay: particle.delay,
                      ease: [0.2, 0.8, 0.25, 1],
                    }}
                  />
                ))
              : null}

            <motion.div
              className="relative mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-success-soft text-success"
              initial={reduceMotion ? false : { scale: 0.72, rotate: -7 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 18, delay: 0.08 }}
            >
              <Home className="size-8" strokeWidth={2.4} aria-hidden="true" />
              <Sparkles
                className="absolute -top-2 -right-2 size-5 text-gold"
                aria-hidden="true"
              />
            </motion.div>
            <p className="text-xs font-semibold tracking-[0.12em] text-success-ink uppercase">
              {eyebrow}
            </p>
            <h2
              id="celebration-title"
              className="text-balance mt-2 text-2xl font-semibold tracking-[-0.035em] text-foreground"
            >
              {title}
            </h2>
            {message || description ? (
              <div className="mt-2 text-sm leading-6 text-muted">
                {message ?? description}
              </div>
            ) : null}
            {metric ? (
              <div className="mt-4 inline-flex rounded-full bg-accent-soft px-3.5 py-1.5 text-sm font-semibold text-accent-ink">
                {metric}
              </div>
            ) : null}
            {children ? <div className="mt-5">{children}</div> : null}
            {onClose ? (
              <Button className="mt-6 w-full" onClick={onClose}>
                {actionLabel}
              </Button>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
