import { cn } from "@/lib/cn";

export function Spinner({
  className,
  label = "Loading",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      role="status"
      className={cn("inline-flex items-center gap-2 text-sm text-foreground-secondary", className)}
    >
      <span
        aria-hidden="true"
        className="border-border border-t-primary inline-block size-4 animate-spin rounded-full border-2"
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
