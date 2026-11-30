import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Shared FRAGIX graphite shell for organiser workspace routes. */
export function OrganiserWorkspaceShell({
  children,
  className,
  maxWidth = "max-w-3xl",
}: {
  children: ReactNode;
  className?: string;
  maxWidth?: "max-w-3xl" | "max-w-4xl";
}) {
  return (
    <div className={cn("min-h-[70vh] overflow-x-clip bg-arena-950 text-white", className)}>
      <div className={cn("mx-auto w-full px-4 py-8 sm:px-6 sm:py-10", maxWidth)}>{children}</div>
    </div>
  );
}

export function WorkspacePageHeader({
  eyebrow = "Workspace",
  title,
  description,
  backLink,
}: {
  eyebrow?: string;
  title: string;
  description?: ReactNode;
  backLink?: ReactNode;
}) {
  return (
    <header className="border-b-2 border-accent-600 pb-6">
      {backLink ? <div className="mb-4 text-sm text-slate-400">{backLink}</div> : null}
      <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-accent-300 uppercase">
        <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
        {eyebrow}
      </p>
      <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
        {title}
      </h1>
      {description ? (
        <div className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">{description}</div>
      ) : null}
    </header>
  );
}
