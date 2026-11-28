import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Compact auth surface with Competitive Arena typography. */
export function AuthPageShell({
  eyebrow,
  title,
  lede,
  children,
  footer,
  className,
}: {
  eyebrow: string;
  title: string;
  lede: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full min-w-0 max-w-md overflow-x-clip px-4 py-10 sm:px-6",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
          <span aria-hidden="true" className="inline-block h-3 w-1 shrink-0 bg-accent-600" />
          {eyebrow}
        </p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight break-words uppercase sm:text-4xl">
          {title}
        </h1>
        <div className="mt-3 text-sm leading-relaxed text-slate-600">{lede}</div>
      </div>
      <div className="mt-6 min-w-0 border border-slate-deep/15 bg-paper p-4 sm:p-6">{children}</div>
      {footer !== undefined ? <div className="mt-4 text-sm text-slate-600">{footer}</div> : null}
    </div>
  );
}
