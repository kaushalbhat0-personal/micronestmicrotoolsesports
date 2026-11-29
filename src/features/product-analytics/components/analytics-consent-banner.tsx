"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { Route } from "next";

type BannerState = "loading" | "hidden" | "visible";

/**
 * Opt-in analytics banner. Not preselected. Declining does not block product use.
 */
export function AnalyticsConsentBanner({ initialKnown }: { initialKnown: boolean }) {
  const [state, setState] = useState<BannerState>(initialKnown ? "hidden" : "loading");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (initialKnown) {
      setState("hidden");
      return;
    }
    setState("visible");
  }, [initialKnown]);

  async function choose(status: "accepted" | "declined"): Promise<void> {
    setPending(true);
    try {
      await fetch("/api/analytics/consent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ status }),
      });
    } finally {
      setPending(false);
      setState("hidden");
    }
  }

  if (state !== "visible") {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-labelledby="analytics-consent-title"
      aria-describedby="analytics-consent-desc"
      className="border-t border-white/15 bg-arena-950 text-white"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="min-w-0">
          <p id="analytics-consent-title" className="text-sm font-bold tracking-wide uppercase">
            Optional product analytics
          </p>
          <p id="analytics-consent-desc" className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-300">
            Help FRAGIX understand activation journeys (signup, onboarding, sharing, tournaments,
            tools). First-party only — no advertising trackers, no fingerprints, no private player
            IDs or verification evidence. You can change this anytime in{" "}
            <Link
              href={"/settings/analytics" as Route}
              className="font-semibold text-slate-100 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              analytics settings
            </Link>
            .
          </p>
        </div>
        <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              void choose("declined");
            }}
            className="inline-flex min-h-[44px] items-center justify-center border border-white/40 px-4 text-sm font-bold tracking-wide uppercase hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60"
          >
            Decline
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              void choose("accepted");
            }}
            className="inline-flex min-h-[44px] items-center justify-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600 disabled:opacity-60"
          >
            Accept analytics
          </button>
        </div>
      </div>
    </div>
  );
}
