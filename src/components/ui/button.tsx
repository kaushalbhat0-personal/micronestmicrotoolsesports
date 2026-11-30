import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const variantClass: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-foreground hover:bg-primary-hover border border-primary hover:border-primary-hover focus-visible:outline-ring",
  secondary:
    "border border-border bg-surface text-foreground hover:bg-steel-100 focus-visible:outline-ring",
  ghost:
    "border border-transparent bg-transparent text-foreground hover:bg-steel-100 focus-visible:outline-ring",
  danger:
    "border border-danger/40 bg-transparent text-danger hover:bg-danger/10 focus-visible:outline-danger",
};

const sizeClass: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-xs",
  md: "min-h-[44px] px-4 text-sm",
  lg: "min-h-12 px-6 text-sm",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-none font-bold tracking-wide uppercase",
        "focus-visible:outline-2 focus-visible:outline-offset-2",
        "disabled:pointer-events-none disabled:opacity-50",
        variantClass[variant],
        sizeClass[size],
        className,
      )}
      {...props}
    />
  );
}
