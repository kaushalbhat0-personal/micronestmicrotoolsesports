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
import {
  isOrganizerTrustState,
  organizerTrustLabel,
} from "@/features/organizers/domain/trust";
import { canAccessOrganiserCreate } from "@/features/account-identity/domain/capabilities";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import { createClient } from "@/lib/supabase/server";
import { PageViewTracker } from "@/features/product-analytics/components/page-view-tracker";
import { Badge } from "@/components/ui";
import { OrganiserWorkspaceNav } from "./_components/workspace-nav";
import { OrganiserVerificationSection } from "./_components/verification-section";
import {
  OrganiserWorkspaceShell,
  WorkspacePageHeader,
} from "./_components/workspace-shell";
import {
  WorkspaceEmptyOrganizers,
  WorkspacePlayerPortalOnly,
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

function trustBadgeTone(
  trustState: string,
): "success" | "warning" | "neutral" | "danger" | "info" {
  if (trustState === "confirmed") return "success";
  if (trustState === "submitted" || trustState === "under_review") return "info";
  if (trustState === "rejected" || trustState === "revoked") return "danger";
  if (trustState === "expired") return "warning";
  return "neutral";
}

function formatTrust(trustState: string): string {
  if (isOrganizerTrustState(trustState)) {
    return organizerTrustLabel(trustState);
  }
  return "Verification status unavailable";
}

function formatRole(role: string): string {
  if (role === "owner") return "Owner";
  if (role === "admin") return "Admin";
  if (role === "staff") return "Staff";
  return role;
}

function OrganiserOverview({
  organizer,
  verification,
}: {
  organizer: ManagedOrganizer;
  verification: OrganizerVerificationStatusView | null;
}) {
  return (
    <section aria-labelledby="organiser-overview-heading" className="mt-6">
      <OrganiserWorkspaceNav organizerId={organizer.id} active="overview" />
      <div className="mt-6 border border-white/10 bg-arena-900 p-4 sm:p-6">
        <p className="text-xs font-bold tracking-[0.18em] text-accent-300 uppercase">Overview</p>
        <h2
          id="organiser-overview-heading"
          className="font-display mt-2 text-xl font-extrabold tracking-tight uppercase"
        >
          {organizer.name}
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-300">
          <span className="font-mono text-slate-400">@{organizer.slug}</span>
          <span aria-hidden="true">·</span>
          <span>{formatRole(organizer.role)}</span>
          <Badge tone={trustBadgeTone(organizer.trustState)} className="normal-case tracking-normal">
            {formatTrust(organizer.trustState)}
          </Badge>
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Organiser verification does not automatically grant tournament publishing approval.
        </p>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="border border-white/10 bg-arena-900 p-4">
          <h3 className="text-sm font-semibold text-white">Next steps</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-300">
            <li>Keep your public organiser identity accurate.</li>
            <li>
              Confirm verification before drafting tournaments. Native registration is not
              available — listings use external registration links only.
            </li>
            <li>
              Share your public profile when ready:{" "}
              <Link
                href={`/organizers/${organizer.slug}` as Route}
                className="font-semibold text-accent-300 underline-offset-4 hover:underline"
              >
                /organizers/{organizer.slug}
              </Link>
            </li>
          </ul>
        </div>
        <div className="border border-white/10 bg-arena-900 p-4">
          <h3 className="text-sm font-semibold text-white">Tournaments</h3>
          <p className="mt-2 text-sm text-slate-300">
            Confirmed organisers can draft listings and submit them for Super Admin review. Public
            discovery stays published-only.
          </p>
          <Link
            href={`/workspace/organizer/tournaments?organizer=${organizer.id}` as Route}
            className="mt-3 inline-flex min-h-[44px] items-center text-sm font-semibold text-accent-300 underline-offset-4 hover:underline"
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
      <p role="status" className="text-sm text-slate-300">
        Select an organiser workspace. You manage {organizers.length} profiles.
      </p>
      <ul className="mt-4 grid gap-3">
        {organizers.map((organizer) => (
          <li key={organizer.id} className="border border-white/10 bg-arena-900 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-white">{organizer.name}</h2>
                <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-300">
                  <span className="font-mono text-slate-400">@{organizer.slug}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRole(organizer.role)}</span>
                  <Badge
                    tone={trustBadgeTone(organizer.trustState)}
                    className="normal-case tracking-normal"
                  >
                    {formatTrust(organizer.trustState)}
                  </Badge>
                </p>
              </div>
              <Link
                href={`/workspace/organizer?organizer=${organizer.id}` as Route}
                className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700"
              >
                Open workspace
              </Link>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-slate-300">
        Need another profile?{" "}
        <Link
          href={"/onboarding/organiser" as Route}
          className="font-semibold text-accent-300 underline-offset-4 hover:underline"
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
    const capabilities = await resolveAccountCapabilities(client);
    if (capabilities !== null && !canAccessOrganiserCreate(capabilities)) {
      return <WorkspacePlayerPortalOnly />;
    }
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
    <OrganiserWorkspaceShell>
      <PageViewTracker eventName="organiser_workspace_viewed" />
      <WorkspacePageHeader
        title="Organiser workspace"
        description="Organiser profiles you own or administer. Membership and role are enforced on the server."
      />
      <Suspense fallback={<WorkspaceSkeleton />}>
        {requested === undefined ? (
          <WorkspaceBody />
        ) : (
          <WorkspaceBody requestedOrganizerId={requested} />
        )}
      </Suspense>
    </OrganiserWorkspaceShell>
  );
}
