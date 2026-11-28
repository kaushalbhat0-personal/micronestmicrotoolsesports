// Shared mobile filter disclosure for public directories (P23-B).
// Client boundary holds disclosure state only; filter forms remain server
// children so filtering still works without JavaScript on desktop (lg+).

"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export function DirectoryFilterDisclosure({
  children,
  activeCount,
  label = "filters",
}: {
  children: ReactNode;
  activeCount: number;
  /** Short noun for the toggle label, e.g. "filters". */
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    panelRef.current
      ?.querySelector<HTMLElement>("input, select, button")
      ?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const showLabel =
    open
      ? `Hide ${label}`
      : `Show ${label}${activeCount > 0 ? ` (${activeCount} active)` : ""}`;

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen((value) => !value);
        }}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 border border-ink-900/30 bg-paper px-4 text-sm font-bold tracking-wide text-ink-900 uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600 sm:w-auto lg:hidden"
      >
        <span>{showLabel}</span>
        <span
          aria-hidden="true"
          className={cn(
            "inline-block text-xs leading-none transition-transform motion-reduce:transition-none",
            open && "rotate-180",
          )}
        >
          ▾
        </span>
      </button>
      <div
        ref={panelRef}
        id={panelId}
        className={cn(open && "block", !open && "hidden lg:block")}
      >
        <div className="mt-4 lg:mt-0">{children}</div>
      </div>
    </div>
  );
}
