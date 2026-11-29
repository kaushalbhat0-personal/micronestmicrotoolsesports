import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { MarketingCTA } from "@/components/marketing/cta-button";
import { PageViewTracker } from "@/features/product-analytics/components/page-view-tracker";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Organiser onboarding",
  description: "Continue into FRAGIX tournament organiser workspace.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Organiser onboarding (P22 / P23-D).
 * Routes authenticated users into the existing organiser workspace without
 * inventing privileges. An organiser may be an individual tournament operator.
 */
export default async function OrganiserOnboardingPage() {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  if (user === null) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
        <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
          Tournament organiser
        </p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight uppercase">
          Organiser onboarding
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          Sign in to continue. You do not need to be an esports organisation — independent
          tournament operators are welcome.
        </p>
        <div className="mt-6">
          <MarketingCTA href={"/login?next=/onboarding/organiser" as Route}>
            Sign in
          </MarketingCTA>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <PageViewTracker eventName="organiser_onboarding_started" />
      <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
        <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
        Step 2 · Organiser path
      </p>
      <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight uppercase">
        Continue to organiser workspace
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">
        You are signed in. Organiser capabilities use the existing FRAGIX organiser workspace —
        membership and publishing rights are enforced on the server, never by this page alone.
      </p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-600">
        <li>Open the workspace to review organiser profiles linked to your account.</li>
        <li>List community tournaments for discovery when your membership allows it.</li>
        <li>FRAGIX does not host brackets, live scoring, or prize escrow.</li>
        <li>
          Creating new organiser profiles or publishing tournaments may still be phase-gated —
          the workspace states this clearly when writes are unavailable.
        </li>
      </ul>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <MarketingCTA href={"/workspace/organizer" as Route}>Open organiser workspace</MarketingCTA>
        <MarketingCTA href={"/tournaments" as Route} variant="ghost-on-light">
          Browse tournaments
        </MarketingCTA>
      </div>
      <p className="mt-6 text-sm text-slate-600">
        Want a competitive player identity too?{" "}
        <Link
          href="/onboarding/profile"
          className="font-semibold text-accent-600 underline-offset-4 hover:underline"
        >
          Complete player onboarding
        </Link>
        .
      </p>
    </div>
  );
}
