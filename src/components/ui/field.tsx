"use client";

import {
  useId,
  type ChangeEvent,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

import { cn } from "./cn";

export interface FieldProps extends HTMLAttributes<HTMLDivElement> {
  label?: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  error?: ReactNode;
  optional?: boolean;
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional = false,
  children,
  className,
  ...props
}: FieldProps) {
  return (
    <div className={cn("space-y-2", className)} {...props}>
      {label ? (
        <div className="flex items-baseline justify-between gap-3">
          <label htmlFor={htmlFor} className="text-sm font-medium text-foreground">
            {label}
          </label>
          {optional ? (
            <span className="text-xs text-subtle">Optional</span>
          ) : null}
        </div>
      ) : null}
      {children}
      {error ? (
        <p className="text-xs leading-5 text-danger-ink" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-5 text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export function Input({ className, invalid, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-xl border border-border-strong bg-surface-raised px-3.5 text-sm text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.025)] outline-none transition-[border-color,box-shadow,background-color] placeholder:text-subtle hover:border-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/10 disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-subtle",
        invalid && "border-danger focus:border-danger focus:ring-danger/10",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export interface MoneyInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  currencySymbol?: string;
  containerClassName?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  onValueChange?: (value: number) => void;
}

export function MoneyInput({
  id,
  label,
  hint,
  error,
  currencySymbol = "$",
  containerClassName,
  className,
  onChange,
  onValueChange,
  min = 0,
  step = "0.01",
  ...props
}: MoneyInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange?.(event);
    const parsedValue = Number(event.currentTarget.value);
    onValueChange?.(Number.isFinite(parsedValue) ? parsedValue : 0);
  }

  return (
    <Field
      label={label}
      htmlFor={inputId}
      hint={hint}
      error={error}
      className={containerClassName}
    >
      <div className="relative">
        <span
          className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-medium text-muted"
          aria-hidden="true"
        >
          {currencySymbol}
        </span>
        <Input
          id={inputId}
          type="number"
          inputMode="decimal"
          min={min}
          step={step}
          invalid={Boolean(error)}
          className={cn("pl-8 tabular-nums", className)}
          onChange={handleChange}
          {...props}
        />
      </div>
    </Field>
  );
}
