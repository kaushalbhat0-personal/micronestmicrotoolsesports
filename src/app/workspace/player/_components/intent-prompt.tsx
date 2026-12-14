"use client";

import type { Route } from "next";
import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_PREFIX = "fragix:intent-prompt-dismissed:";

/**
 * Non-blocking prompt for existing players with unset intent.
 * Dismissal persists in localStorage for this browser (no new backend table).
 * Distinct from profile completeness / discoverability prompts.
 */
export function IntentPrompt({ userId }: { userId: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const key = `${STORAGE_PREFIX}${userId}`;
      if (window.localStorage.getItem(key) === "1") {
        setVisible(false);
        return;
      }
      setVisible(true);
    } catch {
      setVisible(true);
    }
  }, [userId]);

  function dismiss(): void {
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${userId}`, "1");
    } catch {
      // Ignore storage failures; hide for this mount only.
    }
    setVisible(false);
  }

  if (!visible) {
    return null;
  }

  return (
    <aside
      aria-labelledby="intent-prompt-heading"
      className="mt-6 border border-accent-600/40 bg-accent-600/5 p-4"
    >
      <h2
        id="intent-prompt-heading"
        className="text-sm font-bold tracking-wide text-slate-900 uppercase"
      >
        Tell FRAGIX how you play
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        Optional private preferences about your competitive style and team situation. This is not
        profile completeness or discoverability.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link
          href={"/onboarding/intent" as Route}
          className="inline-flex min-h-[44px] items-center justify-center bg-accent-600 px-4 text-sm font-semibold text-white"
        >
          Set preferences
        </Link>
        <button
          type="button"
          onClick={dismiss}
          className="inline-flex min-h-[44px] items-center justify-center border border-slate-300 px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100"
        >
          Dismiss
        </button>
      </div>
    </aside>
  );
}

export function IntentSetBadge({
  playerKindLabel,
  teamSituationLabel,
}: {
  playerKindLabel: string | null;
  teamSituationLabel: string | null;
}) {
  const parts = [playerKindLabel, teamSituationLabel].filter(
    (v): v is string => typeof v === "string" && v.length > 0,
  );
  if (parts.length === 0) {
    return null;
  }
  return (
    <div className="mt-6 rounded-[4px] border border-arena-line bg-arena-900 p-4 text-paper">
      <p className="text-xs font-bold tracking-[0.14em] text-slate-light uppercase">
        How you play
      </p>
      <p className="mt-2 text-sm font-semibold text-paper">{parts.join(" · ")}</p>
      <p className="mt-2">
        <Link
          href={"/settings/profile#studio-how-you-play" as Route}
          className="text-sm font-semibold text-accent-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
        >
          Edit in settings
        </Link>
      </p>
    </div>
  );
}
