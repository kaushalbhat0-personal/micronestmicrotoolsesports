// Organizer writer (P9 + P27.1).
// - ORGANIZER_SELF_CREATE_ENABLED: self-service create via create_own_organizer RPC.
// - ORGANIZER_WRITES_ENABLED: still OFF for profile update + tournament drafts.
// Identity is session-derived (ensureAppUser + auth.uid() inside RPCs).
// Clients never supply owner/user/role; role is hard-coded to owner in SQL.

import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureAppUser } from "@/features/player-profile/server/ensure-app-user";
import {
  ORGANIZER_SELF_CREATE_ENABLED,
  OrganizerCreateForbiddenError,
  OrganizerDirectoryValidationError,
  OrganizerOperationError,
  OrganizerSelfCreateDisabledError,
  OrganizerWriteDisabledError,
} from "../domain/organizer";
import { canAccessOrganiserCreate } from "@/features/account-identity/domain/capabilities";
import {
  createOrganizerInputSchema,
  createTournamentInputSchema,
  updateOrganizerInputSchema,
  updateTournamentInputSchema,
  type CreateOrganizerInput,
  type CreateTournamentInput,
  type UpdateOrganizerInput,
  type UpdateTournamentInput,
} from "../schemas/manage";

/** Broad write kill switch (tournaments / profile updates). Stays OFF in P27.1. */
export const ORGANIZER_WRITES_ENABLED: boolean = false;

export { ORGANIZER_SELF_CREATE_ENABLED };

async function assertOrganiserCreateAllowed(client: SupabaseClient): Promise<void> {
  const {
    data: { user },
  } = await client.auth.getUser();
  if (user === null) {
    throw new OrganizerCreateForbiddenError();
  }

  const [{ data: profile }, membership] = await Promise.all([
    client.from("player_profiles").select("user_id").eq("user_id", user.id).maybeSingle(),
    client
      .from("organizer_members")
      .select("organizer_id", { count: "exact", head: true })
      .eq("user_id", user.id),
  ]);

  const allowed = canAccessOrganiserCreate({
    hasPlayerProfile: profile !== null,
    hasOrganiserMembership: (membership.count ?? 0) > 0,
    managedTeamCount: 0,
    managedOrganiserCount: membership.count ?? 0,
  });
  if (!allowed) {
    throw new OrganizerCreateForbiddenError();
  }
}

function isBroadWriteDisabled(): boolean {
  return !ORGANIZER_WRITES_ENABLED;
}

function isSelfCreateDisabled(): boolean {
  return !ORGANIZER_SELF_CREATE_ENABLED;
}

interface PostgrestErrorLike {
  code?: string;
  message?: string;
}

function isPostgrestError(value: unknown): value is PostgrestErrorLike {
  return typeof value === "object" && value !== null && ("code" in value || "message" in value);
}

export function parseCreateOrganizerInput(input: unknown): CreateOrganizerInput {
  try {
    return createOrganizerInputSchema.parse(input);
  } catch {
    throw new OrganizerDirectoryValidationError();
  }
}

export function parseUpdateOrganizerInput(input: unknown): UpdateOrganizerInput {
  try {
    return updateOrganizerInputSchema.parse(input);
  } catch {
    throw new OrganizerDirectoryValidationError();
  }
}

export function parseCreateTournamentInput(input: unknown): CreateTournamentInput {
  try {
    return createTournamentInputSchema.parse(input);
  } catch {
    throw new OrganizerDirectoryValidationError();
  }
}

export function parseUpdateTournamentInput(input: unknown): UpdateTournamentInput {
  try {
    return updateTournamentInputSchema.parse(input);
  } catch {
    throw new OrganizerDirectoryValidationError();
  }
}

/**
 * P27.1 self-service create. Calls SECURITY DEFINER create_own_organizer.
 * Actor = auth.uid(); membership role hard-coded to owner in SQL.
 */
export async function createOrganizerOp(
  client: SupabaseClient,
  input: unknown
): Promise<{ id: string; slug: string }> {
  const parsed = parseCreateOrganizerInput(input);
  await ensureAppUser(client);
  if (isSelfCreateDisabled()) {
    throw new OrganizerSelfCreateDisabledError();
  }
  await assertOrganiserCreateAllowed(client);

  const { data, error } = await client.rpc("create_own_organizer", {
    p_slug: parsed.slug,
    p_name: parsed.name,
    p_region_code: parsed.regionCode,
    p_organizer_type: parsed.organizerType,
    p_game_keys: parsed.gameKeys,
    p_description: parsed.description ?? null,
    p_website_url: parsed.websiteUrl ?? null,
    p_social_links: parsed.socialLinks ?? null,
  });

  if (error) {
    if (
      isPostgrestError(error) &&
      (error.code === "23505" || /slug conflict/i.test(error.message ?? ""))
    ) {
      throw new OrganizerDirectoryValidationError();
    }
    if (isPostgrestError(error) && /not authorized/i.test(error.message ?? "")) {
      throw new OrganizerCreateForbiddenError();
    }
    throw new OrganizerOperationError();
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (
    !row ||
    typeof (row as { id?: unknown }).id !== "string" ||
    typeof (row as { slug?: unknown }).slug !== "string"
  ) {
    throw new OrganizerOperationError();
  }
  return row as { id: string; slug: string };
}

export async function updateOrganizerOp(
  client: SupabaseClient,
  input: unknown
): Promise<{ id: string }> {
  const parsed = parseUpdateOrganizerInput(input);
  await ensureAppUser(client);
  if (isBroadWriteDisabled()) {
    throw new OrganizerWriteDisabledError();
  }
  void parsed;
  throw new OrganizerWriteDisabledError();
}

export async function createTournamentDraftOp(
  client: SupabaseClient,
  input: unknown
): Promise<{ id: string; slug: string }> {
  const parsed = parseCreateTournamentInput(input);
  await ensureAppUser(client);
  if (isBroadWriteDisabled()) {
    throw new OrganizerWriteDisabledError();
  }
  void parsed;
  throw new OrganizerWriteDisabledError();
}

export async function updateTournamentDraftOp(
  client: SupabaseClient,
  input: unknown
): Promise<{ id: string }> {
  const parsed = parseUpdateTournamentInput(input);
  await ensureAppUser(client);
  if (isBroadWriteDisabled()) {
    throw new OrganizerWriteDisabledError();
  }
  void parsed;
  throw new OrganizerWriteDisabledError();
}

export function assertModerationTransitionAllowed(transition: string): never {
  throw new OrganizerWriteDisabledError();
  void transition;
}
