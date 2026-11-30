import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Shared field chrome for forms — label + control + hint/error. */
export function Field({
  label,
  htmlFor,
  required,
  optional,
  hint,
  error,
  children,
  className,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  className?: string;
}) {
  const describedBy =
    error && htmlFor
      ? `${htmlFor}-error`
      : hint && htmlFor
        ? `${htmlFor}-hint`
        : undefined;

  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-foreground">
        <span>{label}</span>
        {required ? (
          <span className="ml-1 text-xs font-medium text-danger" aria-hidden="true">
            *
          </span>
        ) : null}
        {optional && !required ? (
          <span className="ml-1 text-xs font-medium text-foreground-muted">(optional)</span>
        ) : null}
      </label>
      <div
        className="min-w-0"
        // Consumers should set aria-describedby / aria-invalid on the control.
        data-field-describedby={describedBy}
      >
        {children}
      </div>
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={htmlFor ? `${htmlFor}-hint` : undefined} className="text-xs text-foreground-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
