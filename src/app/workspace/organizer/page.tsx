import type { Metadata } from "next";
import type { Route } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import {
  listManagedOrganizers,
  type ManagedOrganizer,
} from "@/features/organizers/server/organizer-workspace";
import { resolveOrganizerContext } from "@/features/organizers/server/organizer-context";
import {
  getOrganizerVerificationStatus,
} from "@/features/organizers/server/organizer-verification";
import type { OrganizerVerificationStatusView } from "@/features/organizers/domain/verification";
import { ORGANIZER_VERIFICATION_ENABLED } from "@/features/organizers/domain/verification";
import { createClient } from "@/lib/supabase/server";
import { PageViewTracker } from "@/features/product-analytics/components/page-view-tracker";
import { OrganiserWorkspaceNav } from "./_components/workspace-nav";
import { OrganiserVerificationSection } from "./_components/verification-section";
import {
  WorkspaceEmptyOrganizers,
  WorkspaceSignInPrompt,
  WorkspaceSkeleton,
  WorkspaceUnavailable,
} from "./_components/workspace-states";

export const metadata: Metadata = {
  title: "Organizer workspace",
  description: "Manage your tournament organizer profiles and drafts.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function pickActiveOrganizer(
  organizers: ManagedOrganizer[],
  requestedId: string | undefined
): ManagedOrganizer | null {
  if (organizers.length === 0) {
    return null;
  }
  if (requestedId && isUuid(requestedId)) {
    const match = organizers.find((o) => o.id === requestedId);
    if (match) {
      return match;
    }
  }
  if (organizers.length === 1) {
    return organizers[0] ?? null;
  }
  return null;
}

function OrganiserOverview({
  organizer,
  verification,
}: {
  organizer: ManagedOrganizer;
  verification: OrganizerVerificationStatusView | null;
}) {
  return (
    <section
      aria-labelledby="organiser-overview-heading"
      className="mt-6 rounded-lg border border-slate-200 bg-white p-4 sm:p-6"
    >
      <OrganiserWorkspaceNav organizerId={organizer.id} />
      <div className="mt-6">
        <p className="text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">Overview</p>
        <h2 id="organiser-overview-heading" className="font-display mt-2 text-xl font-extrabold tracking-tight uppercase">
          {organizer.name}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          @{organizer.slug} · Role: <span className="font-medium text-slate-900">{organizer.role}</span>{" "}
          · Trust: {organizer.trustState}
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-sm font-semibold text-slate-900">Next steps</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
            <li>Keep your public organiser identity accurate.</li>
            <li>
              Confirm verification before drafting tournaments. Native registration is not
              available — listings use external registration URLs only.
            </li>
            <li>
              Share your public profile when ready:{" "}
              <Link
                href={`/organizers/${organizer.slug}` as Route}
                className="font-semibold text-accent-600 underline-offset-4 hover:underline"
              >
                /organizers/{organizer.slug}
              </Link>
            </li>
          </ul>
        </div>
        <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
          <h3 className="text-sm font-semibold text-slate-900">Tournaments</h3>
          <p className="mt-2 text-sm text-slate-600">
            Confirmed organisers can draft listings and submit them for Super Admin review.
            Public discovery stays published-only.
          </p>
          <Link
            href={`/workspace/organizer/tournaments?organizer=${organizer.id}` as Route}
            className="mt-3 inline-flex min-h-[44px] items-center text-sm font-semibold text-accent-600 underline-offset-4 hover:underline"
          >
            Manage tournaments
          </Link>
        </div>
      </div>

      {ORGANIZER_VERIFICATION_ENABLED ? (
        <OrganiserVerificationSection organizerId={organizer.id} status={verification} />
      ) : null}
    </section>
  );
}

function OrganiserSelector({ organizers }: { organizers: ManagedOrganizer[] }) {
  return (
    <div className="mt-6">
      <p role="status" className="text-sm text-slate-600">
        Select an organiser workspace. You manage {organizers.length} profiles.
      </p>
      <ul className="mt-4 grid gap-4">
        {organizers.map((organizer) => (
          <li key={organizer.id} className="rounded-lg border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-semibold">{organizer.name}</h2>
                <p className="mt-1 text-sm text-slate-600">
                  @{organizer.slug} · {organizer.role} · {organizer.trustState}
                </p>
              </div>
              <Link
                href={`/workspace/organizer?organizer=${organizer.id}` as Route}
                className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"
              >
                Open workspace
              </Link>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-slate-600">
        Need another profile?{" "}
        <Link
          href={"/onboarding/organiser" as Route}
          className="font-semibold text-accent-600 underline-offset-4 hover:underline"
        >
          Create organiser
        </Link>
      </p>
    </div>
  );
}

async function WorkspaceBody({
  requestedOrganizerId,
}: {
  requestedOrganizerId?: string | undefined;
}) {
  const client = await createClient();
  let organizers: ManagedOrganizer[];
  try {
    organizers = await listManagedOrganizers(client);
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return <WorkspaceSignInPrompt />;
    }
    return <WorkspaceUnavailable />;
  }

  if (organizers.length === 0) {
    return <WorkspaceEmptyOrganizers />;
  }

  async function loadVerification(
    organizerId: string,
  ): Promise<OrganizerVerificationStatusView | null> {
    if (!ORGANIZER_VERIFICATION_ENABLED) {
      return null;
    }
    try {
      return await getOrganizerVerificationStatus(client, organizerId);
    } catch {
      return null;
    }
  }

  // URL organizer id is never trusted alone: must resolve via membership.
  if (requestedOrganizerId && isUuid(requestedOrganizerId)) {
    try {
      const ctx = await resolveOrganizerContext(client, requestedOrganizerId);
      if (ctx === null) {
        // Not a member (or missing): fall back to selector / single without leaking existence.
        const active = pickActiveOrganizer(organizers, undefined);
        if (active) {
          return (
            <OrganiserOverview
              organizer={active}
              verification={await loadVerification(active.id)}
            />
          );
        }
        return <OrganiserSelector organizers={organizers} />;
      }
      const matched = organizers.find((o) => o.id === ctx.organizerId);
      if (matched) {
        return (
          <OrganiserOverview
            organizer={matched}
            verification={await loadVerification(matched.id)}
          />
        );
      }
    } catch {
      return <WorkspaceUnavailable />;
    }
  }

  const active = pickActiveOrganizer(organizers, requestedOrganizerId);
  if (active) {
    return (
      <OrganiserOverview
        organizer={active}
        verification={await loadVerification(active.id)}
      />
    );
  }
  return <OrganiserSelector organizers={organizers} />;
}

export default async function OrganizerWorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ organizer?: string }>;
}) {
  const params = await searchParams;
  const requested = typeof params.organizer === "string" ? params.organizer : undefined;

  return (
    <div className="mx-auto w-full max-w-3xl overflow-x-clip px-4 py-10 sm:px-6">
      <PageViewTracker eventName="organiser_workspace_viewed" />
      <p className="flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-accent-600 uppercase">
        <span aria-hidden="true" className="inline-block h-3 w-1 bg-accent-600" />
        Workspace
      </p>
      <h1 className="font-display mt-2 text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
        Organiser workspace
      </h1>
      <p className="mt-3 text-sm text-slate-600">
        Organiser profiles you own or administer. Membership and role are enforced on the server.
      </p>
      <Suspense fallback={<WorkspaceSkeleton />}>
        {requested === undefined ? (
          <WorkspaceBody />
        ) : (
          <WorkspaceBody requestedOrganizerId={requested} />
        )}
      </Suspense>
    </div>
  );
}
