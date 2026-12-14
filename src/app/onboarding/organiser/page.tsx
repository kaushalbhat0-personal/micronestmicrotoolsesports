import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { MarketingCTA } from "@/components/marketing/cta-button";
import { PageViewTracker } from "@/features/product-analytics/components/page-view-tracker";
import { canAccessOrganiserCreate } from "@/features/account-identity/domain/capabilities";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import { listManagedOrganizers } from "@/features/organizers/server/organizer-workspace";
import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import { createClient } from "@/lib/supabase/server";
import { OrganiserCreateForm } from "./_components/organiser-create-form";

export const metadata: Metadata = {
  title: "Organiser onboarding",
  description: "Create a FRAGIX tournament organiser workspace.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Organiser onboarding (P22 / P23-D + P27.1 self-service create).
 * Authenticated users can create an organiser; membership is provisioned
 * server-side. Publication privileges are not granted by this page.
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
          Sign in to create your organiser workspace. Independent tournament operators are welcome.
        </p>
        <div className="mt-6">
          <MarketingCTA href={"/login/organiser?next=/onboarding/organiser" as Route}>
            Organiser sign in
          </MarketingCTA>
        </div>
      </div>
    );
  }

  const capabilities = await resolveAccountCapabilities(client);
  if (capabilities !== null && !canAccessOrganiserCreate(capabilities)) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
        <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
          Tournament organiser
        </p>
        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight uppercase">
          Organiser portal only
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          Player accounts stay in the player portal. Organiser creation is available
          after organiser sign-in with an organiser account.
        </p>
        <div className="mt-6">
          <MarketingCTA href={"/workspace/player" as Route}>Player home</MarketingCTA>
        </div>
      </div>
    );
  }

  let existingCount = 0;
  try {
    const managed = await listManagedOrganizers(client);
    existingCount = managed.length;
  } catch (error) {
    if (!(error instanceof UnauthenticatedError)) {
      // Fall through with create form; workspace will surface load errors.
      existingCount = 0;
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <PageViewTracker eventName="organiser_onboarding_started" />
      <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
        <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
        Organiser path
      </p>
      <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight uppercase">
        Create your organiser
      </h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">
        Creating an organiser establishes a FRAGIX organiser workspace and makes you its owner.
        Tournament publication still requires moderator review — this step does not grant live
        listing powers.
      </p>

      {existingCount > 0 ? (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          You already manage {existingCount}{" "}
          {existingCount === 1 ? "organiser profile" : "organiser profiles"}.{" "}
          <Link
            href={"/workspace/organizer" as Route}
            className="font-semibold text-accent-600 underline-offset-4 hover:underline"
          >
            Open workspace
          </Link>{" "}
          or create another below.
        </div>
      ) : null}

      <div className="mt-8 rounded-lg border border-slate-200 bg-white p-4 sm:p-6">
        <OrganiserCreateForm />
      </div>

      <ul className="mt-6 list-disc space-y-2 pl-5 text-sm text-slate-600">
        <li>FRAGIX does not host brackets, live scoring, or prize escrow.</li>
        <li>WhatsApp and social channels distribute your FRAGIX links only.</li>
        <li>
          Want a competitive player identity too?{" "}
          <Link
            href="/onboarding/profile"
            className="font-semibold text-accent-600 underline-offset-4 hover:underline"
          >
            Complete player onboarding
          </Link>
          .
        </li>
      </ul>
    </div>
  );
}
