// Resolve account identity capabilities from the verified session (P0-5).
// Server-only. Never accepts a user id argument. Uses RLS-scoped reads.

import type { SupabaseClient } from "@supabase/supabase-js";
import type { AccountCapabilities } from "../domain/capabilities";
import { getOwnProfile } from "@/features/player-profile/server/player-profile";

/**
 * Returns null when there is no authenticated session.
 * Capabilities are derived from existing player_profiles / memberships —
 * never inferred from signup intent or client flags.
 */
export async function resolveAccountCapabilities(
  client: SupabaseClient,
): Promise<AccountCapabilities | null> {
  const {
    data: { user },
  } = await client.auth.getUser();
  if (user === null) {
    return null;
  }

  const [profile, organiserCount, teamCount] = await Promise.all([
    getOwnProfile(client).catch(() => null),
    countOwnOrganiserMemberships(client),
    countOwnTeamMemberships(client),
  ]);

  return {
    hasPlayerProfile: profile !== null,
    hasOrganiserMembership: organiserCount > 0,
    managedOrganiserCount: organiserCount,
    managedTeamCount: teamCount,
  };
}

async function countOwnOrganiserMemberships(client: SupabaseClient): Promise<number> {
  const { count, error } = await client
    .from("organizer_members")
    .select("organizer_id", { count: "exact", head: true });
  if (error || count === null) {
    return 0;
  }
  return count;
}

async function countOwnTeamMemberships(client: SupabaseClient): Promise<number> {
  // Prefer membership rows (RLS-scoped). Also count teams visible via owner
  // RLS so dual-purpose accounts keep Team workspace after cleanup edges.
  const [members, owned] = await Promise.all([
    client.from("team_members").select("team_id", { count: "exact", head: true }),
    client.from("teams").select("id", { count: "exact", head: true }),
  ]);
  const memberCount = members.error || members.count === null ? 0 : members.count;
  const ownedCount = owned.error || owned.count === null ? 0 : owned.count;
  return Math.max(memberCount, ownedCount);
}
