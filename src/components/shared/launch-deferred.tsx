import Link from "next/link";
import type { Route } from "next";
import { MarketingCTA } from "@/components/marketing/cta-button";

/** Reversible public unavailable shell for deferred launch surfaces (P22). */
export function LaunchDeferredPage({
  title,
  lede,
}: {
  title: string;
  lede: string;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
        <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
        Deferred for launch
      </p>
      <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
        {title}
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">{lede}</p>
      <p className="mt-3 text-sm text-slate-600">
        FRAGIX is launching first for competitive players and tournament organisers. This surface
        remains in the product for a future release — existing data and modules are preserved.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <MarketingCTA href={"/players" as Route}>Discover players</MarketingCTA>
        <MarketingCTA href={"/tournaments" as Route} variant="ghost-on-light">
          Discover tournaments
        </MarketingCTA>
      </div>
      <p className="mt-6 text-sm text-slate-600">
        <Link
          href="/about"
          className="font-semibold text-accent-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
        >
          Read about FRAGIX availability
        </Link>
      </p>
    </div>
  );
}
