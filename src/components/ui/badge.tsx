import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

const toneClass: Record<BadgeTone, string> = {
  neutral: "border-border bg-steel-100 text-foreground-secondary",
  accent: "border-accent-600/30 bg-accent-600/10 text-accent-700",
  success: "border-success/35 bg-success/10 text-success",
  warning: "border-warning/40 bg-warning/15 text-amber-900",
  danger: "border-danger/40 bg-danger/10 text-red-800",
  info: "border-navy-800/30 bg-white text-navy-800",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-none border px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase",
        toneClass[tone],
        className,
      )}
      {...props}
    />
  );
}
