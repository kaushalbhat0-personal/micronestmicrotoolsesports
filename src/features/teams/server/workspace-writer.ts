// Owner workspace writer (P14-D6) — VALIDATION + GATE + RPC contracts.
// WORKSPACE_WRITES_ENABLED gates Teams create/settings only (not organizer,
// tournament, moderation, or news). Below the gate, mutations go through
// SECURITY DEFINER RPCs only (create_team / update_team_settings) — never
// direct table INSERT/UPDATE from the browser client.

import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureAppUser } from "@/features/player-profile/server/ensure-app-user";
import {
  WORKSPACE_WRITES_ENABLED,
  WorkspaceDisabledError,
  WorkspaceOperationError,
  WorkspaceValidationError,
} from "../domain/workspace";
import {
  addTeamRosterMemberSchema,
  createTeamInputSchema,
  rosterSearchQuerySchema,
  updateTeamSettingsSchema,
  type AddTeamRosterMemberInput,
  type CreateTeamInput,
  type UpdateTeamSettingsInput,
} from "../schemas/workspace";
import type { RosterPlayerSearchHit } from "../domain/workspace";

/** Re-export for existing imports; source of truth is domain/workspace.ts. */
export { WORKSPACE_WRITES_ENABLED };

function isDisabled(): boolean {
  return !WORKSPACE_WRITES_ENABLED;
}

interface PostgrestErrorLike {
  code?: string;
  message?: string;
}

function isPostgrestError(value: unknown): value is PostgrestErrorLike {
  return typeof value === "object" && value !== null && ("code" in value || "message" in value);
}

export function parseCreateTeamInput(input: unknown): CreateTeamInput {
  try {
    return createTeamInputSchema.parse(input);
  } catch {
    throw new WorkspaceValidationError();
  }
}

export function parseUpdateTeamSettingsInput(input: unknown): UpdateTeamSettingsInput {
  try {
    return updateTeamSettingsSchema.parse(input);
  } catch {
    throw new WorkspaceValidationError();
  }
}

export async function createTeamOp(
  client: SupabaseClient,
  input: unknown,
): Promise<{ id: string; slug: string }> {
  const parsed = parseCreateTeamInput(input);
  await ensureAppUser(client);
  if (isDisabled()) {
    throw new WorkspaceDisabledError();
  }
  // --- Below the gate (acceptance sequence only) ---
  const { data, error } = await client.rpc("create_team", {
    p_slug: parsed.slug,
    p_name: parsed.name,
    p_game_key: parsed.gameKey,
    p_region_code: parsed.regionCode,
    p_current_level: parsed.currentLevel,
    p_target_level: parsed.targetLevel,
    p_description: parsed.description ?? null,
    p_recruiting: parsed.recruiting,
    p_is_public: parsed.isPublic,
  });
  if (error) {
    if (isPostgrestError(error) && (error.code === "23505" || /slug conflict/i.test(error.message ?? ""))) {
      throw new WorkspaceValidationError();
    }
    throw new WorkspaceOperationError();
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (
    !row ||
    typeof (row as { id?: unknown }).id !== "string" ||
    typeof (row as { slug?: unknown }).slug !== "string"
  ) {
    throw new WorkspaceOperationError();
  }
  return row as { id: string; slug: string };
}

export async function updateTeamSettingsOp(
  client: SupabaseClient,
  input: unknown,
): Promise<{ id: string }> {
  const parsed = parseUpdateTeamSettingsInput(input);
  await ensureAppUser(client);
  if (isDisabled()) {
    throw new WorkspaceDisabledError();
  }
  // --- Below the gate (acceptance sequence only) ---
  const { data, error } = await client.rpc("update_team_settings", {
    p_team_id: parsed.teamId,
    p_name: parsed.patch.name,
    p_region_code: parsed.patch.regionCode,
    p_current_level: parsed.patch.currentLevel,
    p_target_level: parsed.patch.targetLevel,
    p_description: parsed.patch.description ?? null,
    p_recruiting: parsed.patch.recruiting,
    p_is_public: parsed.patch.isPublic,
  });
  if (error || !data) {
    throw new WorkspaceOperationError();
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof (row as { id?: unknown }).id !== "string") {
    throw new WorkspaceOperationError();
  }
  return row as { id: string };
}

export function parseRosterSearchQuery(input: unknown): string {
  try {
    return rosterSearchQuerySchema.parse(input);
  } catch {
    throw new WorkspaceValidationError();
  }
}

export function parseAddTeamRosterMemberInput(input: unknown): AddTeamRosterMemberInput {
  try {
    return addTeamRosterMemberSchema.parse(input);
  } catch {
    throw new WorkspaceValidationError();
  }
}

/** Public-field player search for roster addition. Never returns private game IDs. */
export async function searchFragixPlayersForRosterOp(
  client: SupabaseClient,
  query: unknown,
): Promise<RosterPlayerSearchHit[]> {
  const q = parseRosterSearchQuery(query);
  await ensureAppUser(client);
  if (isDisabled()) {
    throw new WorkspaceDisabledError();
  }
  const { data, error } = await client.rpc("search_fragix_players_for_roster", {
    p_query: q,
  });
  if (error) {
    throw new WorkspaceOperationError();
  }
  const rows = Array.isArray(data) ? data : [];
  const hits: RosterPlayerSearchHit[] = [];
  for (const row of rows) {
    const r = row as {
      user_id?: unknown;
      handle?: unknown;
      display_name?: unknown;
    };
    if (
      typeof r.user_id !== "string" ||
      typeof r.handle !== "string" ||
      typeof r.display_name !== "string"
    ) {
      throw new WorkspaceOperationError();
    }
    hits.push({
      key: r.user_id,
      handle: r.handle,
      display_name: r.display_name,
    });
  }
  return hits;
}

/** Captain/owner adds an existing FRAGIX player account — no external IGNs. */
export async function addTeamRosterMemberOp(
  client: SupabaseClient,
  input: unknown,
): Promise<{ teamId: string; memberKey: string; role: string }> {
  const parsed = parseAddTeamRosterMemberInput(input);
  await ensureAppUser(client);
  if (isDisabled()) {
    throw new WorkspaceDisabledError();
  }
  const { data, error } = await client.rpc("add_team_roster_member", {
    p_team_id: parsed.teamId,
    p_member_user_id: parsed.memberUserId,
    p_role: parsed.role,
    p_game_role: parsed.gameRole ?? null,
  });
  if (error) {
    if (
      isPostgrestError(error) &&
      (error.code === "23505" || /already a member|player profile required|player account required/i.test(error.message ?? ""))
    ) {
      throw new WorkspaceValidationError();
    }
    throw new WorkspaceOperationError();
  }
  const row = Array.isArray(data) ? data[0] : data;
  const r = row as { team_id?: unknown; user_id?: unknown; role?: unknown } | null;
  if (
    !r ||
    typeof r.team_id !== "string" ||
    typeof r.user_id !== "string" ||
    typeof r.role !== "string"
  ) {
    throw new WorkspaceOperationError();
  }
  // Opaque membership key for callers — never rendered; session remains the only identity source.
  return { teamId: r.team_id, memberKey: r.user_id, role: r.role };
}
