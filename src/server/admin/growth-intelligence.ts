// P25 Growth & Operations Intelligence — read-only aggregates.
// Gate: requireSuperAdmin(session) → createAdminClient() for counts/scans.
// Never returns BGMI Player IDs, evidence paths, or reviewer notes.
// Completeness/eligibility reuse D-G1-08 + FRAGIX-C1A predicates (no second policy).

import type { SupabaseClient } from "@supabase/supabase-js";
import { getProfileCompleteness } from "@/features/player-profile/server/completeness";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import {
  ageDays,
  averageHours,
  conversionPercent,
  isRegistryOwnershipEligible,
  parseGrowthWindow,
  ratePercent,
  windowStartIso,
  type GrowthWindow,
} from "@/server/admin/growth-math";
import type { MetricResult } from "@/server/admin/overview";
import { createAdminClient } from "@/server/supabase-admin";

const SCAN_LIMIT = 5000;

export interface RateMetric {
  count: number | null;
  rate: number | null;
  denominator: number | null;
  error?: string | undefined;
}

export interface FunnelStage {
  id: string;
  label: string;
  count: number | null;
  conversionFromPrevious: number | null;
  available: boolean;
  unavailableReason?: string | undefined;
  definition: string;
}

export interface AttentionItem {
  id: string;
  title: string;
  count: number | null;
  why: string;
  actionHref: string;
  actionLabel: string;
  error?: string | undefined;
}

export interface GrowthIntelligenceReport {
  window: GrowthWindow;
  windowStartIso: string | null;
  generatedAtIso: string;
  overview: {
    totalPlayerProfiles: MetricResult;
    newProfilesInWindow: MetricResult;
    completeProfiles: RateMetric;
    discoveryOptIn: RateMetric;
    approvedOwnership: MetricResult;
    registryEligibleDiscoverable: MetricResult;
    pendingOwnership: MetricResult;
    activeTeams: MetricResult;
    totalTournaments: MetricResult;
    newTournamentsInWindow: MetricResult;
    totalOrganisers: MetricResult;
  };
  funnel: FunnelStage[];
  discovery: {
    completeProfiles: MetricResult;
    optedIn: MetricResult;
    notOptedIn: MetricResult;
    optedInNotEligible: MetricResult;
    eligibleDiscoverable: MetricResult;
    idMismatch: MetricResult;
  };
  verification: {
    pending: MetricResult;
    approved: MetricResult;
    rejected: MetricResult;
    withdrawn: MetricResult;
    idMismatch: MetricResult;
    oldestPendingAgeDays: MetricResult;
    averageReviewHours: MetricResult;
  };
  teamsTournaments: {
    totalTeams: MetricResult;
    teamsCreatedInWindow: MetricResult;
    teamsWithActiveMembers: MetricResult;
    teamsWithoutActiveMembers: MetricResult;
    tournamentsByLifecycle: ReadonlyArray<{ lifecycle: string; count: number }>;
    upcomingPublished: MetricResult;
    organisersWithTournaments: MetricResult;
  };
  attention: AttentionItem[];
  unavailable: ReadonlyArray<{ metric: string; reason: string }>;
}

async function exactCount(
  query: PromiseLike<{ count: number | null; error: { message?: string } | null }>,
): Promise<MetricResult> {
  try {
    const { count, error } = await query;
    if (error) {
      return { count: null, error: "Unavailable" };
    }
    return { count: count ?? 0 };
  } catch {
    return { count: null, error: "Unavailable" };
  }
}

function asRate(
  count: MetricResult,
  denominator: MetricResult,
): RateMetric {
  if (count.error || denominator.error) {
    return {
      count: count.count,
      denominator: denominator.count,
      rate: null,
      error: count.error ?? denominator.error,
    };
  }
  return {
    count: count.count,
    denominator: denominator.count,
    rate: ratePercent(count.count, denominator.count),
  };
}

interface ProfileScanRow {
  user_id: string;
  handle: string;
  display_name: string;
  avatar_path: string | null;
  bio: string | null;
  is_discoverable: boolean;
  created_at: string;
}

interface DerivedProfileStats {
  complete: number;
  optedIn: number;
  notOptedIn: number;
  completeIds: Set<string>;
  optedInIds: Set<string>;
  error?: string | undefined;
}

async function deriveProfileStats(
  admin: ReturnType<typeof createAdminClient>,
): Promise<DerivedProfileStats> {
  const { data: profiles, error: profileError } = await admin
    .from("player_profiles")
    .select("user_id,handle,display_name,avatar_path,bio,is_discoverable,created_at")
    .limit(SCAN_LIMIT + 1);

  if (profileError) {
    return {
      complete: 0,
      optedIn: 0,
      notOptedIn: 0,
      completeIds: new Set(),
      optedInIds: new Set(),
      error: "Unavailable",
    };
  }
  if (!profiles) {
    return {
      complete: 0,
      optedIn: 0,
      notOptedIn: 0,
      completeIds: new Set(),
      optedInIds: new Set(),
    };
  }
  if (profiles.length > SCAN_LIMIT) {
    return {
      complete: 0,
      optedIn: 0,
      notOptedIn: 0,
      completeIds: new Set(),
      optedInIds: new Set(),
      error: "Scan limit exceeded — aggregate RPC required",
    };
  }

  const { data: gameRows, error: gameError } = await admin
    .from("player_game_profiles")
    .select("player_user_id");

  if (gameError) {
    return {
      complete: 0,
      optedIn: 0,
      notOptedIn: 0,
      completeIds: new Set(),
      optedInIds: new Set(),
      error: "Unavailable",
    };
  }

  const gameCounts = new Map<string, number>();
  for (const row of gameRows ?? []) {
    const id = String((row as { player_user_id: string }).player_user_id);
    gameCounts.set(id, (gameCounts.get(id) ?? 0) + 1);
  }

  const completeIds = new Set<string>();
  const optedInIds = new Set<string>();
  let optedIn = 0;
  let notOptedIn = 0;

  for (const raw of profiles) {
    const row = raw as ProfileScanRow;
    if (row.is_discoverable) {
      optedIn += 1;
      optedInIds.add(row.user_id);
    } else {
      notOptedIn += 1;
    }
    const completeness = getProfileCompleteness(
      {
        handle: row.handle,
        displayName: row.display_name,
        avatarPath: row.avatar_path,
        bio: row.bio,
      },
      gameCounts.get(row.user_id) ?? 0,
    );
    if (completeness.complete) {
      completeIds.add(row.user_id);
    }
  }

  return {
    complete: completeIds.size,
    optedIn,
    notOptedIn,
    completeIds,
    optedInIds,
  };
}

interface EligibilityStats {
  eligibleDiscoverable: number;
  optedInNotEligible: number;
  bgmiIdPresent: number;
  error?: string | undefined;
}

async function deriveEligibilityStats(
  admin: ReturnType<typeof createAdminClient>,
  profileStats: DerivedProfileStats,
): Promise<EligibilityStats> {
  if (profileStats.error) {
    return {
      eligibleDiscoverable: 0,
      optedInNotEligible: 0,
      bgmiIdPresent: 0,
      error: profileStats.error,
    };
  }

  const { data: bgmiRows, error: bgmiError } = await admin
    .from("player_game_profiles")
    .select("player_user_id,game_user_id")
    .eq("game_key", "bgmi")
    .limit(SCAN_LIMIT + 1);

  if (bgmiError) {
    return {
      eligibleDiscoverable: 0,
      optedInNotEligible: 0,
      bgmiIdPresent: 0,
      error: "Unavailable",
    };
  }
  if ((bgmiRows?.length ?? 0) > SCAN_LIMIT) {
    return {
      eligibleDiscoverable: 0,
      optedInNotEligible: 0,
      bgmiIdPresent: 0,
      error: "Scan limit exceeded — aggregate RPC required",
    };
  }

  const liveBgmi = new Map<string, string | null>();
  let bgmiIdPresent = 0;
  for (const row of bgmiRows ?? []) {
    const r = row as { player_user_id: string; game_user_id: string | null };
    liveBgmi.set(r.player_user_id, r.game_user_id);
    if (typeof r.game_user_id === "string" && r.game_user_id.trim().length > 0) {
      bgmiIdPresent += 1;
    }
  }

  const { data: approvedCases, error: caseError } = await admin
    .from("player_bgmi_ownership_cases")
    .select("player_id,claimed_game_user_id")
    .eq("status", "approved")
    .limit(SCAN_LIMIT + 1);

  if (caseError) {
    return {
      eligibleDiscoverable: 0,
      optedInNotEligible: 0,
      bgmiIdPresent,
      error: "Unavailable",
    };
  }
  if ((approvedCases?.length ?? 0) > SCAN_LIMIT) {
    return {
      eligibleDiscoverable: 0,
      optedInNotEligible: 0,
      bgmiIdPresent,
      error: "Scan limit exceeded — aggregate RPC required",
    };
  }

  const approvedClaim = new Map<string, string | null>();
  for (const row of approvedCases ?? []) {
    const r = row as { player_id: string; claimed_game_user_id: string | null };
    approvedClaim.set(r.player_id, r.claimed_game_user_id);
  }

  let eligibleDiscoverable = 0;
  let optedInNotEligible = 0;

  for (const userId of profileStats.optedInIds) {
    const eligible =
      profileStats.completeIds.has(userId) &&
      isRegistryOwnershipEligible({
        approvedClaimedId: approvedClaim.get(userId),
        liveBgmiGameUserId: liveBgmi.get(userId),
      });
    if (eligible) {
      eligibleDiscoverable += 1;
    } else {
      optedInNotEligible += 1;
    }
  }

  return { eligibleDiscoverable, optedInNotEligible, bgmiIdPresent };
}

async function ownershipStatusCount(
  admin: ReturnType<typeof createAdminClient>,
  status: string,
): Promise<MetricResult> {
  return exactCount(
    admin
      .from("player_bgmi_ownership_cases")
      .select("id", { count: "exact", head: true })
      .eq("status", status),
  );
}

export async function getGrowthIntelligence(
  sessionClient: SupabaseClient,
  rawWindow?: string | undefined,
): Promise<GrowthIntelligenceReport> {
  await requireSuperAdmin(sessionClient);
  const window = parseGrowthWindow(rawWindow);
  const now = new Date();
  const startIso = windowStartIso(window, now);
  const admin = createAdminClient();

  const profileStatsPromise = deriveProfileStats(admin);

  const [
    totalPlayerProfiles,
    newProfilesInWindow,
    registeredAccounts,
    approvedOwnership,
    pendingOwnership,
    rejectedOwnership,
    withdrawnOwnership,
    idMismatchOwnership,
    activeTeams,
    totalTeams,
    teamsCreatedInWindow,
    totalTournaments,
    newTournamentsInWindow,
    totalOrganisers,
    ownershipSubmitted,
    profileStats,
  ] = await Promise.all([
    exactCount(admin.from("player_profiles").select("user_id", { count: "exact", head: true })),
    startIso
      ? exactCount(
          admin
            .from("player_profiles")
            .select("user_id", { count: "exact", head: true })
            .gte("created_at", startIso),
        )
      : exactCount(
          admin.from("player_profiles").select("user_id", { count: "exact", head: true }),
        ),
    exactCount(admin.from("app_users").select("id", { count: "exact", head: true })),
    ownershipStatusCount(admin, "approved"),
    ownershipStatusCount(admin, "pending_review"),
    ownershipStatusCount(admin, "rejected"),
    ownershipStatusCount(admin, "withdrawn"),
    ownershipStatusCount(admin, "id_mismatch"),
    exactCount(
      admin
        .from("teams")
        .select("id", { count: "exact", head: true })
        .eq("lifecycle_status", "active"),
    ),
    exactCount(admin.from("teams").select("id", { count: "exact", head: true })),
    startIso
      ? exactCount(
          admin.from("teams").select("id", { count: "exact", head: true }).gte("created_at", startIso),
        )
      : exactCount(admin.from("teams").select("id", { count: "exact", head: true })),
    exactCount(admin.from("tournaments").select("id", { count: "exact", head: true })),
    startIso
      ? exactCount(
          admin
            .from("tournaments")
            .select("id", { count: "exact", head: true })
            .gte("created_at", startIso),
        )
      : exactCount(admin.from("tournaments").select("id", { count: "exact", head: true })),
    exactCount(admin.from("organizers").select("id", { count: "exact", head: true })),
    exactCount(
      admin
        .from("player_bgmi_ownership_cases")
        .select("id", { count: "exact", head: true })
        .not("submitted_at", "is", null),
    ),
    profileStatsPromise,
  ]);

  const eligibility = await deriveEligibilityStats(admin, profileStats);

  const completeMetric: MetricResult = profileStats.error
    ? { count: null, error: profileStats.error }
    : { count: profileStats.complete };
  const optedInMetric: MetricResult = profileStats.error
    ? { count: null, error: profileStats.error }
    : { count: profileStats.optedIn };
  const notOptedInMetric: MetricResult = profileStats.error
    ? { count: null, error: profileStats.error }
    : { count: profileStats.notOptedIn };
  const eligibleMetric: MetricResult = eligibility.error
    ? { count: null, error: eligibility.error }
    : { count: eligibility.eligibleDiscoverable };
  const optedInNotEligibleMetric: MetricResult = eligibility.error
    ? { count: null, error: eligibility.error }
    : { count: eligibility.optedInNotEligible };
  const bgmiIdMetric: MetricResult = eligibility.error
    ? { count: null, error: eligibility.error }
    : { count: eligibility.bgmiIdPresent };

  // Teams with / without active members (bounded distinct team_id scan).
  let teamsWithActiveMembers: MetricResult = { count: null, error: "Unavailable" };
  let teamsWithoutActiveMembers: MetricResult = { count: null, error: "Unavailable" };
  try {
    const { data: memberRows, error: memberError } = await admin
      .from("team_members")
      .select("team_id")
      .eq("membership_status", "active")
      .limit(SCAN_LIMIT + 1);
    if (memberError) {
      teamsWithActiveMembers = { count: null, error: "Unavailable" };
    } else if ((memberRows?.length ?? 0) > SCAN_LIMIT) {
      teamsWithActiveMembers = {
        count: null,
        error: "Scan limit exceeded — aggregate RPC required",
      };
    } else {
      const withMembers = new Set(
        (memberRows ?? []).map((r) => String((r as { team_id: string }).team_id)),
      );
      teamsWithActiveMembers = { count: withMembers.size };
      if (activeTeams.count !== null) {
        teamsWithoutActiveMembers = {
          count: Math.max(0, activeTeams.count - withMembers.size),
        };
      } else {
        teamsWithoutActiveMembers = { count: null, error: activeTeams.error };
      }
    }
  } catch {
    teamsWithActiveMembers = { count: null, error: "Unavailable" };
    teamsWithoutActiveMembers = { count: null, error: "Unavailable" };
  }

  // Tournament lifecycle breakdown + upcoming published.
  let tournamentsByLifecycle: Array<{ lifecycle: string; count: number }> = [];
  let upcomingPublished: MetricResult = { count: null, error: "Unavailable" };
  try {
    const { data: tRows, error: tError } = await admin
      .from("tournaments")
      .select("lifecycle,starts_at")
      .limit(SCAN_LIMIT + 1);
    if (tError || !tRows) {
      upcomingPublished = { count: null, error: "Unavailable" };
    } else if (tRows.length > SCAN_LIMIT) {
      upcomingPublished = {
        count: null,
        error: "Scan limit exceeded — aggregate RPC required",
      };
    } else {
      const buckets = new Map<string, number>();
      let upcoming = 0;
      const nowMs = now.getTime();
      for (const row of tRows) {
        const r = row as { lifecycle: string; starts_at: string };
        buckets.set(r.lifecycle, (buckets.get(r.lifecycle) ?? 0) + 1);
        if (r.lifecycle === "published" && Date.parse(r.starts_at) > nowMs) {
          upcoming += 1;
        }
      }
      tournamentsByLifecycle = [...buckets.entries()]
        .map(([lifecycle, count]) => ({ lifecycle, count }))
        .sort((a, b) => a.lifecycle.localeCompare(b.lifecycle));
      upcomingPublished = { count: upcoming };
    }
  } catch {
    upcomingPublished = { count: null, error: "Unavailable" };
  }

  // Organisers with at least one tournament (via organizer_id).
  let organisersWithTournaments: MetricResult = { count: null, error: "Unavailable" };
  try {
    const { data: orgLinks, error: orgError } = await admin
      .from("tournaments")
      .select("organizer_id")
      .not("organizer_id", "is", null)
      .limit(SCAN_LIMIT + 1);
    if (orgError) {
      organisersWithTournaments = { count: null, error: "Unavailable" };
    } else if ((orgLinks?.length ?? 0) > SCAN_LIMIT) {
      organisersWithTournaments = {
        count: null,
        error: "Scan limit exceeded — aggregate RPC required",
      };
    } else {
      const ids = new Set(
        (orgLinks ?? []).map((r) => String((r as { organizer_id: string }).organizer_id)),
      );
      organisersWithTournaments = { count: ids.size };
    }
  } catch {
    organisersWithTournaments = { count: null, error: "Unavailable" };
  }

  // Verification timing: pending age + average review hours (timestamps only).
  let oldestPendingAgeDays: MetricResult = { count: null, error: "Unavailable" };
  let averageReviewHours: MetricResult = { count: null, error: "Unavailable" };
  try {
    const { data: pendingRows, error: pendingError } = await admin
      .from("player_bgmi_ownership_cases")
      .select("submitted_at")
      .eq("status", "pending_review")
      .order("submitted_at", { ascending: true })
      .limit(1);
    if (pendingError) {
      oldestPendingAgeDays = { count: null, error: "Unavailable" };
    } else {
      const oldest = (pendingRows?.[0] as { submitted_at: string | null } | undefined)
        ?.submitted_at;
      const days = ageDays(oldest, now);
      oldestPendingAgeDays = days === null ? { count: null } : { count: days };
    }

    const { data: decidedRows, error: decidedError } = await admin
      .from("player_bgmi_ownership_cases")
      .select("submitted_at,decided_at")
      .in("status", ["approved", "rejected"])
      .not("submitted_at", "is", null)
      .not("decided_at", "is", null)
      .limit(SCAN_LIMIT);
    if (decidedError) {
      averageReviewHours = { count: null, error: "Unavailable" };
    } else {
      const avg = averageHours(
        (decidedRows ?? []).map((row) => {
          const r = row as { submitted_at: string | null; decided_at: string | null };
          return { start: r.submitted_at, end: r.decided_at };
        }),
      );
      averageReviewHours =
        avg === null ? { count: null } : { count: Math.round(avg) };
    }
  } catch {
    oldestPendingAgeDays = { count: null, error: "Unavailable" };
    averageReviewHours = { count: null, error: "Unavailable" };
  }

  const incompleteProfiles: MetricResult =
    totalPlayerProfiles.count !== null && completeMetric.count !== null
      ? { count: Math.max(0, totalPlayerProfiles.count - completeMetric.count) }
      : { count: null, error: totalPlayerProfiles.error ?? completeMetric.error };

  const organisersWithoutTournaments: MetricResult =
    totalOrganisers.count !== null && organisersWithTournaments.count !== null
      ? { count: Math.max(0, totalOrganisers.count - organisersWithTournaments.count) }
      : {
          count: null,
          error: totalOrganisers.error ?? organisersWithTournaments.error,
        };

  const funnel: FunnelStage[] = [
    {
      id: "registered",
      label: "Registered accounts",
      count: registeredAccounts.count,
      conversionFromPrevious: null,
      available: registeredAccounts.error === undefined,
      ...(registeredAccounts.error
        ? { unavailableReason: registeredAccounts.error }
        : {}),
      definition: "Rows in app_users (application identity anchors).",
    },
    {
      id: "profile_created",
      label: "Player profiles created",
      count: totalPlayerProfiles.count,
      conversionFromPrevious: conversionPercent(
        totalPlayerProfiles.count,
        registeredAccounts.count,
      ),
      available: totalPlayerProfiles.error === undefined,
      ...(totalPlayerProfiles.error
        ? { unavailableReason: totalPlayerProfiles.error }
        : {}),
      definition: "Rows in player_profiles.",
    },
    {
      id: "profile_complete",
      label: "Profiles completed",
      count: completeMetric.count,
      conversionFromPrevious: conversionPercent(
        completeMetric.count,
        totalPlayerProfiles.count,
      ),
      available: completeMetric.error === undefined,
      ...(completeMetric.error ? { unavailableReason: completeMetric.error } : {}),
      definition:
        "D-G1-08 complete: handle + display name + (avatar OR bio) + ≥1 game profile.",
    },
    {
      id: "bgmi_id",
      label: "BGMI Player ID added",
      count: bgmiIdMetric.count,
      conversionFromPrevious: conversionPercent(
        bgmiIdMetric.count,
        completeMetric.count,
      ),
      available: bgmiIdMetric.error === undefined,
      ...(bgmiIdMetric.error ? { unavailableReason: bgmiIdMetric.error } : {}),
      definition:
        "BGMI game profiles with a non-empty private Player ID field (count only; values never shown).",
    },
    {
      id: "ownership_submitted",
      label: "Ownership verification submitted",
      count: ownershipSubmitted.count,
      conversionFromPrevious: conversionPercent(
        ownershipSubmitted.count,
        bgmiIdMetric.count,
      ),
      available: ownershipSubmitted.error === undefined,
      ...(ownershipSubmitted.error
        ? { unavailableReason: ownershipSubmitted.error }
        : {}),
      definition: "Ownership cases with submitted_at set (left draft via submit RPC).",
    },
    {
      id: "ownership_approved",
      label: "Ownership verification approved",
      count: approvedOwnership.count,
      conversionFromPrevious: conversionPercent(
        approvedOwnership.count,
        ownershipSubmitted.count,
      ),
      available: approvedOwnership.error === undefined,
      ...(approvedOwnership.error
        ? { unavailableReason: approvedOwnership.error }
        : {}),
      definition: "Cases with status=approved.",
    },
    {
      id: "registry_eligible",
      label: "Discoverable & registry-eligible",
      count: eligibleMetric.count,
      conversionFromPrevious: conversionPercent(
        eligibleMetric.count,
        approvedOwnership.count,
      ),
      available: eligibleMetric.error === undefined,
      ...(eligibleMetric.error ? { unavailableReason: eligibleMetric.error } : {}),
      definition:
        "Consent on + D-G1-08 complete + FRAGIX-C1A approved ownership ID match (search_player_directory gate).",
    },
  ];

  const attention: AttentionItem[] = [
    {
      id: "incomplete",
      title: "Incomplete player profiles",
      count: incompleteProfiles.count,
      why: "Players cannot opt into discovery or join team soft-gates until D-G1-08 completeness is met.",
      actionHref: "/workspace/admin/players",
      actionLabel: "Players inventory",
      ...(incompleteProfiles.error ? { error: incompleteProfiles.error } : {}),
    },
    {
      id: "opted_in_not_eligible",
      title: "Opted in but not registry-eligible",
      count: optedInNotEligibleMetric.count,
      why: "Consent is preserved, but these players stay hidden from public search until completeness + approved matching ownership.",
      actionHref: "/workspace/moderation/bgmi-ownership",
      actionLabel: "Ownership reviews",
      ...(optedInNotEligibleMetric.error
        ? { error: optedInNotEligibleMetric.error }
        : {}),
    },
    {
      id: "pending_backlog",
      title: "Pending ownership backlog",
      count: pendingOwnership.count,
      why: "Manual review queue depth. Approvals unlock registry eligibility for consented complete profiles.",
      actionHref: "/workspace/moderation/bgmi-ownership",
      actionLabel: "Open review queue",
      ...(pendingOwnership.error ? { error: pendingOwnership.error } : {}),
    },
    {
      id: "teams_without_members",
      title: "Active teams without active members",
      count: teamsWithoutActiveMembers.count,
      why: "Rosters require real FRAGIX player accounts; empty teams indicate stalled activation.",
      actionHref: "/workspace/admin/teams",
      actionLabel: "Teams inventory",
      ...(teamsWithoutActiveMembers.error
        ? { error: teamsWithoutActiveMembers.error }
        : {}),
    },
    {
      id: "organisers_without_tournaments",
      title: "Organisers without tournament listings",
      count: organisersWithoutTournaments.count,
      why: "Organiser identities exist but have no linked tournament.organizer_id rows yet.",
      actionHref: "/workspace/admin/organisers",
      actionLabel: "Organisers inventory",
      ...(organisersWithoutTournaments.error
        ? { error: organisersWithoutTournaments.error }
        : {}),
    },
  ];

  return {
    window,
    windowStartIso: startIso,
    generatedAtIso: now.toISOString(),
    overview: {
      totalPlayerProfiles,
      newProfilesInWindow,
      completeProfiles: asRate(completeMetric, totalPlayerProfiles),
      discoveryOptIn: asRate(optedInMetric, totalPlayerProfiles),
      approvedOwnership,
      registryEligibleDiscoverable: eligibleMetric,
      pendingOwnership,
      activeTeams,
      totalTournaments,
      newTournamentsInWindow,
      totalOrganisers,
    },
    funnel,
    discovery: {
      completeProfiles: completeMetric,
      optedIn: optedInMetric,
      notOptedIn: notOptedInMetric,
      optedInNotEligible: optedInNotEligibleMetric,
      eligibleDiscoverable: eligibleMetric,
      idMismatch: idMismatchOwnership,
    },
    verification: {
      pending: pendingOwnership,
      approved: approvedOwnership,
      rejected: rejectedOwnership,
      withdrawn: withdrawnOwnership,
      idMismatch: idMismatchOwnership,
      oldestPendingAgeDays,
      averageReviewHours,
    },
    teamsTournaments: {
      totalTeams,
      teamsCreatedInWindow,
      teamsWithActiveMembers,
      teamsWithoutActiveMembers,
      tournamentsByLifecycle,
      upcomingPublished,
      organisersWithTournaments,
    },
    attention,
    unavailable: [
      {
        metric: "Active users / DAU / WAU",
        reason:
          "FRAGIX does not persist login or session activity events suitable for an active-user definition.",
      },
      {
        metric: "Page views / engagement",
        reason: "No product analytics event store is collected in the primary database.",
      },
      {
        metric: "Tournament participation or completion",
        reason:
          "Tournament rows store listing lifecycle and schedule, not player participation outcomes.",
      },
    ],
  };
}
