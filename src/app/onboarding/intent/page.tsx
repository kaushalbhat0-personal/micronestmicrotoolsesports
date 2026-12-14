import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import { getOwnProfile } from "@/features/player-profile/server/player-profile";
import { createClient } from "@/lib/supabase/server";
import { IntentOnboardingForm } from "./intent-form";

export const metadata: Metadata = {
  title: "How do you play?",
  description: "Optional private preferences about how you play on FRAGIX.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function IntentOnboardingPage() {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  if (!user) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
        <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
          Step 3 · How you play
        </p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight uppercase">
          How do you play?
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          Sign in to optionally tell FRAGIX how you play. These preferences stay private.
        </p>
        <p className="mt-6">
          <Link
            href={"/login?next=/onboarding/intent" as Route}
            className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase"
          >
            Log in
          </Link>
        </p>
      </div>
    );
  }

  const capabilities = await resolveAccountCapabilities(client);
  if (
    capabilities !== null &&
    capabilities.hasOrganiserMembership &&
    !capabilities.hasPlayerProfile &&
    capabilities.managedTeamCount === 0
  ) {
    redirect("/workspace/organizer" as Route);
  }

  const profile = await getOwnProfile(client).catch(() => null);
  if (profile === null) {
    redirect("/onboarding/profile" as Route);
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
        Step 3 · How you play
      </p>
      <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
        How do you play?
      </h1>
      <p className="mt-3 text-sm text-slate-600">
        Optional and private. This does not change discoverability, verification, or team
        membership. Skip anytime — you can set or edit this later in profile settings.
      </p>
      <div className="mt-6 rounded-[4px] border border-arena-line bg-arena-900 p-4 text-paper sm:p-6">
        <IntentOnboardingForm
          defaultPlayerKind={profile.player_kind}
          defaultTeamSituation={profile.team_situation}
        />
      </div>
    </div>
  );
}
