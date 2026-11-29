import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminErrorState,
  AdminForbidden,
  AdminSignInPrompt,
} from "@/components/admin/admin-states";
import { GrowthFunnel } from "@/components/admin/growth-funnel";
import { GrowthWindowForm } from "@/components/admin/growth-window-form";
import { MetricCard } from "@/components/admin/metric-card";
import { RateMetricCard } from "@/components/admin/rate-metric-card";
import { getActivationIntelligence } from "@/server/admin/activation-intelligence";
import { getGrowthIntelligence } from "@/server/admin/growth-intelligence";
import { gateAdminPage } from "../_lib/gate";

export const metadata: Metadata = {
  title: "Growth & operations",
};

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mt-10">
      <h2 id={id} className="font-display text-xl font-extrabold tracking-tight uppercase">
        {title}
      </h2>
      <p className="mt-1 max-w-3xl text-sm text-slate-400">{description}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default async function AdminGrowthPage({
  searchParams,
}: {
  searchParams: Promise<{ window?: string }>;
}) {
  const params = await searchParams;
  const gate = await gateAdminPage();

  if (gate.status === "unauthenticated") {
    return (
      <AdminShell
        title="Growth & operations"
        description="Platform growth, activation funnel, and operational attention."
      >
        <AdminSignInPrompt />
      </AdminShell>
    );
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell
        title="Growth & operations"
        description="Platform growth, activation funnel, and operational attention."
      >
        <AdminForbidden />
      </AdminShell>
    );
  }

  let report: Awaited<ReturnType<typeof getGrowthIntelligence>>;
  try {
    report = await getGrowthIntelligence(gate.client, params.window);
  } catch {
    return (
      <AdminShell
        title="Growth & operations"
        description="Platform growth, activation funnel, and operational attention."
      >
        <AdminErrorState message="Growth intelligence could not be loaded." />
      </AdminShell>
    );
  }

  let activation: Awaited<ReturnType<typeof getActivationIntelligence>> | null = null;
  try {
    activation = await getActivationIntelligence(gate.client, params.window);
  } catch {
    activation = null;
  }

  const windowLabel =
    report.window === "all" ? "all time" : `last ${report.window} days`;

  return (
    <AdminShell
      title="Growth & operations"
      description="Server-derived growth, discovery readiness, verification backlog, and activation funnel. Cumulative totals are never presented as windowed activity."
    >
      <GrowthWindowForm current={report.window} />
      <p className="mt-3 text-xs text-slate-500">
        Windowed metrics use created_at ≥{" "}
        {report.windowStartIso
          ? new Date(report.windowStartIso).toLocaleString("en-GB", { timeZone: "UTC" }) +
            " UTC"
          : "— (all time)"}
        . Generated {new Date(report.generatedAtIso).toLocaleString("en-GB", { timeZone: "UTC" })}{" "}
        UTC.
      </p>

      <Section
        id="growth-overview"
        title="Growth overview"
        description={`Cumulative inventory plus new records in the ${windowLabel} window.`}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            label="Player profiles"
            definition="Total player_profiles rows (cumulative)."
            metric={report.overview.totalPlayerProfiles}
            href={"/workspace/admin/players" as Route}
          />
          <MetricCard
            label={`New profiles (${windowLabel})`}
            definition="player_profiles.created_at inside the selected window."
            metric={report.overview.newProfilesInWindow}
          />
          <RateMetricCard
            label="Complete profiles"
            definition="D-G1-08 complete ÷ total profiles."
            metric={report.overview.completeProfiles}
          />
          <RateMetricCard
            label="Discovery opt-in"
            definition="is_discoverable=true ÷ total profiles (consent, not eligibility)."
            metric={report.overview.discoveryOptIn}
          />
          <MetricCard
            label="Approved ownership"
            definition="Cases with status=approved (cumulative)."
            metric={report.overview.approvedOwnership}
          />
          <MetricCard
            label="Registry-eligible discoverable"
            definition="Consent + complete + FRAGIX-C1A approved matching ownership."
            metric={report.overview.registryEligibleDiscoverable}
          />
          <MetricCard
            label="Pending ownership"
            definition="Cases awaiting review (status=pending_review)."
            metric={report.overview.pendingOwnership}
            href={"/workspace/moderation/bgmi-ownership" as Route}
          />
          <MetricCard
            label="Active teams"
            definition="teams.lifecycle_status=active."
            metric={report.overview.activeTeams}
            href={"/workspace/admin/teams" as Route}
          />
          <MetricCard
            label="Tournaments"
            definition="All tournament listing rows (cumulative)."
            metric={report.overview.totalTournaments}
            href={"/workspace/admin/tournaments" as Route}
          />
          <MetricCard
            label={`New tournaments (${windowLabel})`}
            definition="tournaments.created_at inside the selected window."
            metric={report.overview.newTournamentsInWindow}
          />
          <MetricCard
            label="Organisers"
            definition="Organiser registry rows (cumulative)."
            metric={report.overview.totalOrganisers}
            href={"/workspace/admin/organisers" as Route}
          />
        </div>
      </Section>

      <Section
        id="activation-funnel"
        title="Player activation funnel"
        description="Each stage uses the previous measurable stage as conversion denominator. Missing stages are marked unavailable — never approximated."
      >
        <GrowthFunnel stages={report.funnel} />
      </Section>

      <Section
        id="discovery-readiness"
        title="Discovery readiness"
        description="Consent (is_discoverable) is never treated as eligibility. Registry eligibility reuses the FRAGIX-C1A predicate."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            label="Complete profiles"
            definition="D-G1-08 complete profiles."
            metric={report.discovery.completeProfiles}
          />
          <MetricCard
            label="Opted into discovery"
            definition="is_discoverable=true."
            metric={report.discovery.optedIn}
          />
          <MetricCard
            label="Not opted in"
            definition="is_discoverable=false."
            metric={report.discovery.notOptedIn}
          />
          <MetricCard
            label="Opted in, not eligible"
            definition="Consent on but missing completeness and/or approved matching ownership."
            metric={report.discovery.optedInNotEligible}
          />
          <MetricCard
            label="Eligible discoverable"
            definition="Would appear in search_player_directory under current rules."
            metric={report.discovery.eligibleDiscoverable}
          />
          <MetricCard
            label="Ownership ID mismatch"
            definition="Cases with status=id_mismatch."
            metric={report.discovery.idMismatch}
          />
        </div>
      </Section>

      <Section
        id="verification-ops"
        title="Verification operations"
        description="Operational counts from ownership cases. Review actions remain on the existing queue."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            label="Pending"
            definition="status=pending_review."
            metric={report.verification.pending}
            href={"/workspace/moderation/bgmi-ownership" as Route}
          />
          <MetricCard
            label="Approved"
            definition="status=approved."
            metric={report.verification.approved}
          />
          <MetricCard
            label="Rejected"
            definition="status=rejected."
            metric={report.verification.rejected}
          />
          <MetricCard
            label="Withdrawn"
            definition="status=withdrawn."
            metric={report.verification.withdrawn}
          />
          <MetricCard
            label="ID mismatch"
            definition="status=id_mismatch."
            metric={report.verification.idMismatch}
          />
          <MetricCard
            label="Oldest pending (days)"
            definition="Age of the earliest pending submitted_at (whole days)."
            metric={report.verification.oldestPendingAgeDays}
          />
          <MetricCard
            label="Avg review time (hours)"
            definition="Mean hours from submitted_at to decided_at for approved/rejected cases with both timestamps."
            metric={report.verification.averageReviewHours}
          />
        </div>
        <p className="mt-4">
          <Link
            href={"/workspace/moderation/bgmi-ownership" as Route}
            className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700"
          >
            Open BGMI ownership review queue
          </Link>
        </p>
      </Section>

      <Section
        id="teams-tournaments"
        title="Teams & tournaments"
        description="Listing and roster activity. No private roster identities are shown."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            label="Total teams"
            definition="All teams rows."
            metric={report.teamsTournaments.totalTeams}
          />
          <MetricCard
            label={`Teams created (${windowLabel})`}
            definition="teams.created_at inside the window."
            metric={report.teamsTournaments.teamsCreatedInWindow}
          />
          <MetricCard
            label="Teams with active members"
            definition="Distinct team_id with membership_status=active."
            metric={report.teamsTournaments.teamsWithActiveMembers}
          />
          <MetricCard
            label="Active teams without members"
            definition="Active teams minus teams with ≥1 active member."
            metric={report.teamsTournaments.teamsWithoutActiveMembers}
          />
          <MetricCard
            label="Upcoming published"
            definition="lifecycle=published and starts_at in the future."
            metric={report.teamsTournaments.upcomingPublished}
          />
          <MetricCard
            label="Organisers with tournaments"
            definition="Distinct tournaments.organizer_id values."
            metric={report.teamsTournaments.organisersWithTournaments}
          />
        </div>
        {report.teamsTournaments.tournamentsByLifecycle.length > 0 ? (
          <div className="mt-4 overflow-x-auto rounded-none border border-white/10">
            <table className="min-w-full text-left text-sm">
              <caption className="sr-only">Tournament listings by lifecycle</caption>
              <thead className="bg-arena-900 text-[11px] tracking-[0.14em] text-slate-400 uppercase">
                <tr>
                  <th scope="col" className="px-3 py-3 font-bold">
                    Lifecycle
                  </th>
                  <th scope="col" className="px-3 py-3 font-bold">
                    Count
                  </th>
                </tr>
              </thead>
              <tbody>
                {report.teamsTournaments.tournamentsByLifecycle.map((row) => (
                  <tr key={row.lifecycle} className="border-t border-white/10">
                    <td className="px-3 py-3 text-white">{row.lifecycle}</td>
                    <td className="px-3 py-3 tabular-nums text-slate-300">{row.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Section>

      <Section
        id="operational-attention"
        title="Operational attention"
        description="Backlogs and stalled activation — read-only. No automatic interventions."
      >
        <ul className="grid gap-3">
          {report.attention.map((item) => (
            <li
              key={item.id}
              className="rounded-none border border-white/10 bg-arena-900 p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                <p className="font-display text-2xl font-extrabold tabular-nums text-white">
                  {item.count === null
                    ? "—"
                    : new Intl.NumberFormat("en").format(item.count)}
                </p>
              </div>
              <p className="mt-2 text-xs text-slate-400">{item.why}</p>
              {item.error ? (
                <p className="mt-2 text-xs text-accent-300" role="status">
                  {item.error}
                </p>
              ) : null}
              <p className="mt-3">
                <Link
                  href={item.actionHref as Route}
                  className="text-sm font-semibold text-accent-300 underline underline-offset-2 hover:text-white"
                >
                  {item.actionLabel}
                </Link>
              </p>
            </li>
          ))}
        </ul>
      </Section>

      <Section
        id="event-activation"
        title="Consented event activation (P26)"
        description={
          activation?.measurementNote ??
          "Event-based activation metrics require the P26 analytics store and explicit consent."
        }
      >
        {activation === null ? (
          <p className="text-sm text-slate-400" role="status">
            Activation event metrics unavailable.
          </p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activation.events.map((item) => (
                <div
                  key={item.eventName}
                  className="rounded-none border border-white/15 bg-arena-900 p-4"
                >
                  <p className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    {item.label}
                  </p>
                  <p className="mt-2 font-display text-2xl font-extrabold text-white">
                    {item.count === null
                      ? "—"
                      : new Intl.NumberFormat("en").format(item.count)}
                  </p>
                  {!item.available ? (
                    <p className="mt-2 text-xs text-accent-300">{item.unavailableReason}</p>
                  ) : null}
                </div>
              ))}
            </div>
            <h3 className="mt-8 text-sm font-bold tracking-wide text-slate-300 uppercase">
              Event conversions
            </h3>
            <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activation.conversions.map((item) => (
                <li
                  key={item.id}
                  className="rounded-none border border-white/15 bg-arena-900 p-4"
                >
                  <p className="text-xs font-bold tracking-wide text-slate-400 uppercase">
                    {item.label}
                  </p>
                  <p className="mt-2 font-display text-2xl font-extrabold text-white">
                    {item.percent === null ? "—" : `${item.percent}%`}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {item.numerator ?? "—"} / {item.denominator ?? "—"}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">{item.definition}</p>
                  {!item.available ? (
                    <p className="mt-2 text-xs text-accent-300">{item.unavailableReason}</p>
                  ) : null}
                </li>
              ))}
            </ul>
            <ul className="mt-6 space-y-2 text-xs text-slate-500">
              {activation.limitations.map((line) => (
                <li key={line}>• {line}</li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section
        id="methodology"
        title="Metric transparency"
        description="Definitions and known gaps. Full dictionary lives in P25 docs."
      >
        <ul className="space-y-2 text-sm text-slate-300">
          {report.unavailable.map((item) => (
            <li key={item.metric} className="rounded-none border border-dashed border-white/15 p-3">
              <p className="font-semibold text-white">{item.metric}</p>
              <p className="mt-1 text-xs text-slate-400">{item.reason}</p>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-slate-500">
          Private BGMI Player IDs, evidence paths, and reviewer notes are never rendered in this
          workspace. See docs/product-development/P25-growth-operations-intelligence/.
        </p>
      </Section>
    </AdminShell>
  );
}
