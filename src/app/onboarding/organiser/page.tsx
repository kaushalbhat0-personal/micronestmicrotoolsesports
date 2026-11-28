import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { MarketingCTA } from "@/components/marketing/cta-button";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Organiser onboarding",
  description: "Continue into FRAGIX tournament organiser workspace.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Organiser onboarding (P22).
 * Routes authenticated users into the existing organiser workspace without
 * inventing a parallel auth system or client-granted privileges.
 * Organiser membership remains server-authoritative via existing tables/RPCs.
 */
export default async function OrganiserOnboardingPage() {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  if (user === null) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
        <h1 className="font-display text-3xl font-extrabold tracking-tight uppercase">
          Organiser onboarding
        </h1>
        <p className="mt-3 text-sm text-slate-600">Sign in to continue as a tournament organiser.</p>
        <div className="mt-6">
          <MarketingCTA
            href={"/login?next=/onboarding/organiser" as Route}
          >
            Sign in
          </MarketingCTA>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
        <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
        Tournament organiser
      </p>
      <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight uppercase">
        Continue to organiser workspace
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">
        You are authenticated. Organiser capabilities use the existing FRAGIX organiser workspace —
        membership and publishing rights are enforced on the server, never by this page alone.
      </p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-600">
        <li>List and manage community tournament drafts when your organiser membership allows it.</li>
        <li>FRAGIX does not host brackets, live scoring, or prize escrow.</li>
        <li>
          Want a player identity too?{" "}
          <Link
            href="/onboarding/profile"
            className="font-semibold text-accent-600 underline-offset-4 hover:underline"
          >
            Complete player onboarding
          </Link>
          .
        </li>
      </ul>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <MarketingCTA href={"/workspace/organizer" as Route}>Open organiser workspace</MarketingCTA>
        <MarketingCTA href={"/tournaments" as Route} variant="ghost-on-light">
          Browse tournaments
        </MarketingCTA>
      </div>
    </div>
  );
}
