// P24 Super Admin Control Center — operational overview metrics.
// Every call: requireSuperAdmin(session client) → createAdminClient() for
// aggregate counts. RLS blocks authenticated broad reads on most tables;
// service-role is used only after the app gate (same pattern as evidence mint).
// No mutations. Metrics fail independently.

import type { SupabaseClient } from "@supabase/supabase-js";
import { getProfileCompleteness } from "@/features/player-profile/server/completeness";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { createAdminClient } from "@/server/supabase-admin";

export interface MetricResult {
  count: number | null;
  error?: string | undefined;
}

export interface AdminOverviewMetrics {
  totalPlayers: MetricResult;
  completeProfiles: MetricResult;
  discoverablePlayers: MetricResult;
  approvedOwnership: MetricResult;
  pendingOwnership: MetricResult;
  rejectedOwnership: MetricResult;
  invalidatedOwnership: MetricResult;
  totalTeams: MetricResult;
  totalTournaments: MetricResult;
  totalOrganisers: MetricResult;
}

const COMPLETE_SCAN_LIMIT = 5000;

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

async function countCompleteProfiles(
  admin: ReturnType<typeof createAdminClient>,
): Promise<MetricResult> {
  try {
    const { data: profiles, error: profileError } = await admin
      .from("player_profiles")
      .select("user_id,handle,display_name,avatar_path,bio")
      .limit(COMPLETE_SCAN_LIMIT + 1);

    if (profileError) {
      return { count: null, error: "Unavailable" };
    }
    if (!profiles) {
      return { count: 0 };
    }
    if (profiles.length > COMPLETE_SCAN_LIMIT) {
      return {
        count: null,
        error: "Scan limit exceeded — aggregate RPC required",
      };
    }

    const { data: gameRows, error: gameError } = await admin
      .from("player_game_profiles")
      .select("player_user_id");

    if (gameError) {
      return { count: null, error: "Unavailable" };
    }

    const gameCounts = new Map<string, number>();
    for (const row of gameRows ?? []) {
      const id = String((row as { player_user_id: string }).player_user_id);
      gameCounts.set(id, (gameCounts.get(id) ?? 0) + 1);
    }

    let complete = 0;
    for (const row of profiles) {
      const profile = row as {
        user_id: string;
        handle: string;
        display_name: string;
        avatar_path: string | null;
        bio: string | null;
      };
      const result = getProfileCompleteness(
        {
          handle: profile.handle,
          displayName: profile.display_name,
          avatarPath: profile.avatar_path,
          bio: profile.bio,
        },
        gameCounts.get(profile.user_id) ?? 0,
      );
      if (result.complete) {
        complete += 1;
      }
    }
    return { count: complete };
  } catch {
    return { count: null, error: "Unavailable" };
  }
}

/**
 * Server-only overview. Pass the authenticated session client for the gate;
 * aggregates use service-role after authorization.
 */
export async function getAdminOverviewMetrics(
  sessionClient: SupabaseClient,
): Promise<AdminOverviewMetrics> {
  await requireSuperAdmin(sessionClient);
  const admin = createAdminClient();

  const [
    totalPlayers,
    completeProfiles,
    discoverablePlayers,
    approvedOwnership,
    pendingOwnership,
    rejectedOwnership,
    invalidatedOwnership,
    totalTeams,
    totalTournaments,
    totalOrganisers,
  ] = await Promise.all([
    exactCount(
      admin.from("player_profiles").select("user_id", { count: "exact", head: true }),
    ),
    countCompleteProfiles(admin),
    exactCount(
      admin
        .from("player_profiles")
        .select("user_id", { count: "exact", head: true })
        .eq("is_discoverable", true),
    ),
    exactCount(
      admin
        .from("player_bgmi_ownership_cases")
        .select("id", { count: "exact", head: true })
        .eq("status", "approved"),
    ),
    exactCount(
      admin
        .from("player_bgmi_ownership_cases")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending_review"),
    ),
    exactCount(
      admin
        .from("player_bgmi_ownership_cases")
        .select("id", { count: "exact", head: true })
        .eq("status", "rejected"),
    ),
    exactCount(
      admin
        .from("player_bgmi_ownership_cases")
        .select("id", { count: "exact", head: true })
        .eq("status", "id_mismatch"),
    ),
    exactCount(
      admin
        .from("teams")
        .select("id", { count: "exact", head: true })
        .eq("lifecycle_status", "active"),
    ),
    exactCount(admin.from("tournaments").select("id", { count: "exact", head: true })),
    exactCount(admin.from("organizers").select("id", { count: "exact", head: true })),
  ]);

  return {
    totalPlayers,
    completeProfiles,
    discoverablePlayers,
    approvedOwnership,
    pendingOwnership,
    rejectedOwnership,
    invalidatedOwnership,
    totalTeams,
    totalTournaments,
    totalOrganisers,
  };
}
