"use client";

import { ChevronDown } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ensureSectionOpen,
  resolveStudioSectionId,
  toggleSectionOpen,
  type StudioSectionId,
} from "./studio-sections";

export {
  ensureSectionOpen,
  resolveStudioSectionId,
  STUDIO_SECTION_IDS,
  toggleSectionOpen,
  type StudioSectionId,
} from "./studio-sections";

type AccordionContextValue = {
  openIds: ReadonlySet<string>;
  toggle: (id: StudioSectionId) => void;
};

const AccordionContext = createContext<AccordionContextValue | null>(null);

function useAccordionContext(): AccordionContextValue {
  const ctx = useContext(AccordionContext);
  if (ctx === null) {
    throw new Error("StudioAccordionSection must be used within StudioFormAccordion.");
  }
  return ctx;
}

export function StudioFormAccordion({ children }: { children: ReactNode }) {
  const [openIds, setOpenIds] = useState<Set<string>>(
    () =>
      new Set([
        "studio-personal",
        "studio-how-you-play",
        "studio-game",
        "studio-discovery",
        "bgmi-ownership-verification",
        "studio-account",
      ]),
  );

  const ensureOpen = useCallback((id: StudioSectionId) => {
    setOpenIds((prev) => ensureSectionOpen(prev, id));
  }, []);

  const toggle = useCallback((id: StudioSectionId) => {
    setOpenIds((prev) => toggleSectionOpen(prev, id));
  }, []);

  useEffect(() => {
    const openFromHash = (): void => {
      const sectionId = resolveStudioSectionId(window.location.hash);
      if (sectionId !== null) {
        ensureOpen(sectionId);
      }
    };

    openFromHash();
    window.addEventListener("hashchange", openFromHash);

    // Same-hash nav clicks do not fire hashchange — open without toggling closed.
    const onDocumentClick = (event: MouseEvent): void => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a[href^='#']");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const sectionId = resolveStudioSectionId(anchor.hash || anchor.getAttribute("href") || "");
      if (sectionId !== null) {
        ensureOpen(sectionId);
      }
    };
    document.addEventListener("click", onDocumentClick);

    return () => {
      window.removeEventListener("hashchange", openFromHash);
      document.removeEventListener("click", onDocumentClick);
    };
  }, [ensureOpen]);

  const value = useMemo(() => ({ openIds, toggle }), [openIds, toggle]);

  return (
    <AccordionContext.Provider value={value}>
      <div className="min-w-0 space-y-4">{children}</div>
    </AccordionContext.Provider>
  );
}

export function StudioAccordionSection({
  id,
  title,
  children,
}: {
  id: StudioSectionId;
  title: string;
  children: ReactNode;
}) {
  const { openIds, toggle } = useAccordionContext();
  const open = openIds.has(id);
  const reactId = useId();
  const triggerId = `${id}-trigger-${reactId}`;
  const panelId = `${id}-panel-${reactId}`;

  return (
    <section id={id} className="min-w-0 scroll-mt-24">
      <h2 className="m-0">
        <button
          type="button"
          id={triggerId}
          className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[4px] border border-arena-line bg-arena-900 px-4 py-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => {
            toggle(id);
          }}
        >
          <span className="font-display text-base font-bold tracking-tight text-paper uppercase sm:text-lg">
            {title}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`size-5 shrink-0 text-slate-light motion-safe:transition-transform motion-safe:duration-200 motion-reduce:transition-none ${
              open ? "rotate-180" : "rotate-0"
            }`}
            strokeWidth={2}
          />
        </button>
      </h2>
      <div
        id={panelId}
        role="region"
        aria-labelledby={triggerId}
        hidden={!open}
        className="mt-3 min-w-0 space-y-6"
      >
        {children}
      </div>
    </section>
  );
}
