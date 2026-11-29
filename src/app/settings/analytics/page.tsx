import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getAnalyticsPreference } from "@/features/product-analytics/server/consent";
import { AnalyticsPreferenceForm } from "./preference-form";

export const metadata: Metadata = {
  title: "Analytics preference",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AnalyticsSettingsPage() {
  const client = await createClient();
  const preference = await getAnalyticsPreference(client);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">Privacy</p>
      <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight uppercase">
        Product analytics
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600">
        Optional, first-party measurement of FRAGIX activation journeys. Declining does not affect
        signup, profiles, sharing, discovery, or tournaments.
      </p>
      <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-600">
        <li>No advertising pixels or third-party analytics SDKs.</li>
        <li>No browser fingerprinting or raw IP storage.</li>
        <li>No emails, handles, BGMI Player IDs, or verification evidence in event payloads.</li>
      </ul>

      <div className="mt-8">
        <AnalyticsPreferenceForm initial={preference} />
      </div>

      <p className="mt-8 text-sm text-slate-500">
        <Link
          href="/settings/profile"
          className="font-semibold text-accent-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
        >
          Back to profile settings
        </Link>
      </p>
    </div>
  );
}
