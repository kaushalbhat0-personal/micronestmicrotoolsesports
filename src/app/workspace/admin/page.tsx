import type { Metadata } from "next";
import type { Route } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminErrorState,
  AdminForbidden,
  AdminSignInPrompt,
} from "@/components/admin/admin-states";
import { MetricCard } from "@/components/admin/metric-card";
import { getAdminOverviewMetrics } from "@/server/admin/overview";
import { gateAdminPage } from "./_lib/gate";

export const metadata: Metadata = {
  title: "Overview",
};

export default async function AdminOverviewPage() {
  const gate = await gateAdminPage();
  if (gate.status === "unauthenticated") {
    return (
      <AdminShell
        title="Overview"
        description="Operational metrics for the FRAGIX competitive network."
      >
        <AdminSignInPrompt />
      </AdminShell>
    );
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell
        title="Overview"
        description="Operational metrics for the FRAGIX competitive network."
      >
        <AdminForbidden />
      </AdminShell>
    );
  }

  let metrics: Awaited<ReturnType<typeof getAdminOverviewMetrics>>;
  try {
    metrics = await getAdminOverviewMetrics(gate.client);
  } catch {
    return (
      <AdminShell
        title="Overview"
        description="Operational metrics for the FRAGIX competitive network."
      >
        <AdminErrorState message="Overview metrics could not be loaded. Try again shortly." />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title="Overview"
      description="Server-derived operational counts. Empty modules stay honest — no fabricated numbers."
    >
      <section aria-labelledby="ops-metrics-heading">
        <h2 id="ops-metrics-heading" className="sr-only">
          Operational metrics
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <MetricCard
            label="Players"
            definition="Total registered player profiles."
            metric={metrics.totalPlayers}
            href={"/workspace/admin/players" as Route}
          />
          <MetricCard
            label="Complete profiles"
            definition="D-G1-08 complete: handle, display name, avatar or bio, and ≥1 game profile."
            metric={metrics.completeProfiles}
          />
          <MetricCard
            label="Discoverable"
            definition="Profiles with is_discoverable consent enabled (not eligibility)."
            metric={metrics.discoverablePlayers}
          />
          <MetricCard
            label="Pending ownership"
            definition="BGMI ownership cases awaiting super-admin review."
            metric={metrics.pendingOwnership}
            href={"/workspace/moderation/bgmi-ownership" as Route}
          />
          <MetricCard
            label="Approved ownership"
            definition="Cases with an approved BGMI ownership decision."
            metric={metrics.approvedOwnership}
          />
          <MetricCard
            label="Rejected ownership"
            definition="Cases rejected by a reviewer."
            metric={metrics.rejectedOwnership}
          />
          <MetricCard
            label="Invalidated ownership"
            definition="Cases flagged id_mismatch after claim or ID change."
            metric={metrics.invalidatedOwnership}
          />
          <MetricCard
            label="Active teams"
            definition="Teams with lifecycle_status = active."
            metric={metrics.totalTeams}
            href={"/workspace/admin/teams" as Route}
          />
          <MetricCard
            label="Tournament listings"
            definition="All tournament rows across lifecycle states."
            metric={metrics.totalTournaments}
            href={"/workspace/admin/tournaments" as Route}
          />
          <MetricCard
            label="Organisers"
            definition="Tournament organiser identities in the registry."
            metric={metrics.totalOrganisers}
            href={"/workspace/admin/organisers" as Route}
          />
        </div>
      </section>
    </AdminShell>
  );
}
