import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { getOwnOnboardingStatus } from "@/features/player-profile/server/resolve-onboarding";
import { createClient } from "@/lib/supabase/server";
import { PageViewTracker } from "@/features/product-analytics/components/page-view-tracker";
import { ProfileOnboardingForm } from "./onboarding-form";

export const metadata: Metadata = {
  title: "Complete your profile",
  description: "Create your FRAGIX player profile and first game identity.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ProfileOnboardingPage() {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
        <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
          Step 1 · Account
        </p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight uppercase">
          Complete your profile
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          Sign in to build your player profile. Verification is optional and never required to share
          your public profile URL or PNG.
        </p>
        <p className="mt-6">
          <Link
            href={"/login?next=/onboarding/profile" as Route}
            className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase"
          >
            Log in
          </Link>
        </p>
      </div>
    );
  }

  let status: Awaited<ReturnType<typeof getOwnOnboardingStatus>>;
  try {
    status = await getOwnOnboardingStatus(client);
  } catch {
    status = { status: "not_started", completeness: null, isVerified: false };
  }

  if (status.status === "complete") {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
        <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
          Profile complete
        </p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight uppercase">
          You are ready to compete
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          Your profile looks complete. This is not a verification badge. Open settings to share your
          card, opt into player discovery, or submit ownership evidence when you choose.
        </p>
        <ol className="mt-6 list-decimal space-y-2 pl-5 text-sm text-slate-700">
          <li>Share your player card anytime — verification is not required.</li>
          <li>Add a bio or avatar if you have not already (needed for a complete profile).</li>
          <li>Player discovery needs a complete profile, opt-in, and approved BGMI ownership.</li>
        </ol>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href="/settings/profile"
            className="inline-flex min-h-[44px] items-center justify-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase"
          >
            Open profile settings
          </Link>
          <Link
            href="/teams/new"
            className="inline-flex min-h-[44px] items-center justify-center border border-slate-300 px-4 text-sm font-bold tracking-wide uppercase"
          >
            Create a team
          </Link>
          <Link
            href="/players"
            className="inline-flex min-h-[44px] items-center justify-center border border-slate-300 px-4 text-sm font-bold tracking-wide uppercase"
          >
            Discover players
          </Link>
        </div>
      </div>
    );
  }

  const defaultDisplayName =
    typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name
      : undefined;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <PageViewTracker eventName="player_onboarding_started" />
      <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
        Step 2 · Player identity
      </p>
      <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
        Complete your profile
      </h1>
      <p className="mt-3 text-sm text-slate-600">
        Status: <strong>{status.status.replaceAll("_", " ")}</strong>. Add your handle, country, and
        BGMI identity. Self-reported details are never marked verified.
      </p>
      <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
        <li>Public: handle, display name, game profile fields you publish.</li>
        <li>Private: BGMI Player ID and ownership evidence stay off public pages.</li>
        <li>
          A short bio <em>or</em> avatar is required later for a complete profile — add a bio now if
          you can.
        </li>
      </ul>
      <div className="mt-6 border border-slate-200 bg-white p-4 sm:p-6">
        <ProfileOnboardingForm defaultDisplayName={defaultDisplayName} />
      </div>
      <p className="mt-4 text-sm text-slate-600">
        Joining as an organiser instead?{" "}
        <Link
          href="/onboarding/organiser"
          className="font-semibold text-accent-600 underline-offset-4 hover:underline"
        >
          Open organiser onboarding
        </Link>
        .
      </p>
    </div>
  );
}
