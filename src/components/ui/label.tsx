import type { LabelHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Label({
  className,
  required,
  optional,
  children,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement> & {
  required?: boolean;
  optional?: boolean;
}) {
  return (
    <label
      className={cn("block text-sm font-semibold text-foreground", className)}
      {...props}
    >
      <span>{children}</span>
      {required ? (
        <span className="ml-1 text-xs font-medium text-danger" aria-hidden="true">
          *
        </span>
      ) : null}
      {optional && !required ? (
        <span className="ml-1 text-xs font-medium text-foreground-muted">(optional)</span>
      ) : null}
    </label>
  );
}
