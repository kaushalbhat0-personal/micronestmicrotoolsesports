import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Canonical content width — aligned with site chrome (header/footer). */
export const FRAGIX_CONTENT_WIDTH = "mx-auto w-full max-w-6xl px-4 sm:px-6";

export function DirectoryPageShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn(FRAGIX_CONTENT_WIDTH, "py-8 sm:py-10", className)}>{children}</div>;
}

export function DirectoryHero({
  eyebrow,
  title,
  lede,
  children,
}: {
  eyebrow: string;
  title: string;
  lede: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="overflow-hidden bg-arena-950 text-white">
      <div className="border-b-2 border-accent-600 px-4 py-8 sm:px-6">
        <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-accent-300 uppercase">
          <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
          {eyebrow}
        </p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
          {title}
        </h1>
        <div className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">{lede}</div>
        {children !== undefined ? <div className="mt-3 max-w-2xl">{children}</div> : null}
      </div>
    </div>
  );
}

export function InvalidFiltersBanner({ invalid }: { invalid: ReadonlyArray<string> }) {
  if (invalid.length === 0) {
    return null;
  }
  return (
    <p
      role="status"
      className="mt-4 border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
    >
      Some filters were invalid ({invalid.join(", ")}) and were ignored. Showing results for the
      remaining filters.
    </p>
  );
}

/** Shared empty / unavailable panel for directory results. */
export function DirectoryEmptyPanel({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mt-6 border border-slate-200 bg-paper p-6 text-center">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">{title}</h2>
      <div className="mt-2 text-sm text-slate-600">{children}</div>
      {action !== undefined ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
