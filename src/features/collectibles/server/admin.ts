// Super Admin curated collectibles operations (P30.2-B).
// Call sites must already requireSuperAdmin. Session-bound DEFINER RPCs.
// Never accept browser service_role. Never auto-opt users into TCG.

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CollectiblesDuplicateReviewRequiredError,
  CollectiblesForbiddenError,
  CollectiblesOperationError,
  CollectiblesUnauthenticatedError,
  CollectiblesValidationError,
  CollectiblesWritesDisabledError,
} from "../domain/errors";
import type {
  DuplicateCandidate,
  HistoricalPlayerListItem,
  HistoricalPlayerStatus,
} from "../domain/types";
import {
  bindSubjectCardSchema,
  createHistoricalPlayerSchema,
  ensureCommunitySubjectSchema,
  resolveDuplicateSchema,
  setHistoricalStatusSchema,
  setPermissionStatusSchema,
  updateHistoricalPlayerSchema,
  upsertPermissionSchema,
  type CreateHistoricalPlayerInput,
} from "../schemas/admin";
import { COLLECTIBLES_CURATED_WRITES_ENABLED } from "./flags";

interface PostgrestErrorLike {
  code?: string;
  message?: string;
}

function isPostgrestError(value: unknown): value is PostgrestErrorLike {
  return (
    typeof value === "object" &&
    value !== null &&
    ("code" in value || "message" in value)
  );
}

function mapRpcError(error: unknown): never {
  if (isPostgrestError(error)) {
    const msg = (error.message ?? "").toLowerCase();
    const code = error.code ?? "";
    if (code === "28000" || msg.includes("not authenticated")) {
      throw new CollectiblesUnauthenticatedError();
    }
    if (msg.includes("not authorized") || code === "42501") {
      if (msg.includes("collectibles curated writes disabled")) {
        throw new CollectiblesWritesDisabledError();
      }
      throw new CollectiblesForbiddenError();
    }
    if (msg.includes("duplicate review required")) {
      throw new CollectiblesDuplicateReviewRequiredError();
    }
    if (msg.includes("invalid") || code === "22000") {
      throw new CollectiblesValidationError(error.message ?? "Invalid input.");
    }
  }
  throw new CollectiblesOperationError(
    isPostgrestError(error) ? (error.message ?? undefined) : undefined,
  );
}

function assertAppWritesEnabled(): void {
  if (!COLLECTIBLES_CURATED_WRITES_ENABLED) {
    throw new CollectiblesWritesDisabledError();
  }
}

export async function searchHistoricalDuplicates(
  client: SupabaseClient,
  displayName: string,
): Promise<DuplicateCandidate[]> {
  assertAppWritesEnabled();
  const { data, error } = await client.rpc("admin_search_historical_duplicates", {
    p_display_name: displayName,
  });
  if (error) mapRpcError(error);
  const rows = (data ?? []) as Array<{
    historical_player_id: string;
    display_name: string;
    normalized_display_name: string;
    status: string;
  }>;
  return rows.map((r) => ({
    historicalPlayerId: r.historical_player_id,
    displayName: r.display_name,
    normalizedDisplayName: r.normalized_display_name,
    status: r.status,
  }));
}

export async function createHistoricalPlayer(
  client: SupabaseClient,
  raw: CreateHistoricalPlayerInput,
): Promise<{
  historicalPlayerId: string;
  subjectId: string;
  slug: string;
  status: string;
}> {
  assertAppWritesEnabled();
  const input = createHistoricalPlayerSchema.parse(raw);
  const { data, error } = await client.rpc("admin_create_historical_player", {
    p_display_name: input.displayName,
    p_slug: input.slug,
    p_short_bio: input.shortBio ?? null,
    p_primary_game_key: input.primaryGameKey ?? null,
    p_known_as: input.knownAs ?? [],
    p_acknowledge_duplicate_review_id:
      input.acknowledgeDuplicateReviewId ?? null,
  });
  if (error) mapRpcError(error);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new CollectiblesOperationError();
  return {
    historicalPlayerId: row.historical_player_id as string,
    subjectId: row.subject_id as string,
    slug: row.slug as string,
    status: row.status as string,
  };
}

export async function updateHistoricalPlayer(
  client: SupabaseClient,
  raw: unknown,
): Promise<void> {
  assertAppWritesEnabled();
  const input = updateHistoricalPlayerSchema.parse(raw);
  const { error } = await client.rpc("admin_update_historical_player", {
    p_historical_player_id: input.historicalPlayerId,
    p_display_name: input.displayName ?? null,
    p_short_bio: input.shortBio ?? null,
    p_primary_game_key: input.primaryGameKey ?? null,
    p_known_as: input.knownAs ?? null,
    p_curator_notes: input.curatorNotes ?? null,
  });
  if (error) mapRpcError(error);
}

export async function setHistoricalPlayerStatus(
  client: SupabaseClient,
  raw: unknown,
): Promise<{ status: HistoricalPlayerStatus }> {
  assertAppWritesEnabled();
  const input = setHistoricalStatusSchema.parse(raw);
  const { data, error } = await client.rpc(
    "admin_set_historical_player_status",
    {
      p_historical_player_id: input.historicalPlayerId,
      p_status: input.status,
    },
  );
  if (error) mapRpcError(error);
  const row = Array.isArray(data) ? data[0] : data;
  return { status: row.status as HistoricalPlayerStatus };
}

export async function listHistoricalPlayers(
  client: SupabaseClient,
  status: string | null = null,
): Promise<HistoricalPlayerListItem[]> {
  // Listing is admin-gated by the DEFINER RPC; app write flag is not required.
  const { data, error } = await client.rpc("admin_list_historical_players", {
    p_status: status,
    p_limit: 50,
    p_offset: 0,
  });
  if (error) mapRpcError(error);
  const rows = (data ?? []) as Array<{
    historical_player_id: string;
    display_name: string;
    normalized_display_name: string;
    status: HistoricalPlayerStatus;
    subject_id: string;
    slug: string;
    primary_game_key: string | null;
    updated_at: string;
  }>;
  return rows.map((r) => ({
    historicalPlayerId: r.historical_player_id,
    displayName: r.display_name,
    normalizedDisplayName: r.normalized_display_name,
    status: r.status,
    subjectId: r.subject_id,
    slug: r.slug,
    primaryGameKey: r.primary_game_key,
    updatedAt: r.updated_at,
  }));
}

export async function upsertLikenessPermission(
  client: SupabaseClient,
  raw: unknown,
): Promise<{ permissionId: string; status: string }> {
  assertAppWritesEnabled();
  const input = upsertPermissionSchema.parse(raw);
  const { data, error } = await client.rpc("admin_upsert_likeness_permission", {
    p_subject_id: input.subjectId,
    p_scope: input.scope,
    p_permitted_channels: input.permittedChannels,
    p_expires_at: input.expiresAt ?? null,
    p_permission_id: input.permissionId ?? null,
  });
  if (error) mapRpcError(error);
  const row = Array.isArray(data) ? data[0] : data;
  return {
    permissionId: row.permission_id as string,
    status: row.status as string,
  };
}

export async function setLikenessPermissionStatus(
  client: SupabaseClient,
  raw: unknown,
): Promise<{ status: string }> {
  assertAppWritesEnabled();
  const input = setPermissionStatusSchema.parse(raw);
  const { data, error } = await client.rpc(
    "admin_set_likeness_permission_status",
    {
      p_permission_id: input.permissionId,
      p_status: input.status,
      p_decision_notes: input.decisionNotes ?? null,
    },
  );
  if (error) mapRpcError(error);
  const row = Array.isArray(data) ? data[0] : data;
  return { status: row.status as string };
}

export async function createDuplicateReview(
  client: SupabaseClient,
  existingHistoricalPlayerId: string,
  proposedDisplayName: string,
): Promise<{ id: string; status: string }> {
  assertAppWritesEnabled();
  const { data, error } = await client.rpc("admin_create_duplicate_review", {
    p_existing_historical_player_id: existingHistoricalPlayerId,
    p_proposed_display_name: proposedDisplayName,
  });
  if (error) mapRpcError(error);
  const row = Array.isArray(data) ? data[0] : data;
  return { id: row.id as string, status: row.status as string };
}

export async function resolveDuplicateReview(
  client: SupabaseClient,
  raw: unknown,
): Promise<{ status: string }> {
  assertAppWritesEnabled();
  const input = resolveDuplicateSchema.parse(raw);
  const { data, error } = await client.rpc("admin_resolve_duplicate_review", {
    p_review_id: input.reviewId,
    p_status: input.status,
    p_notes: input.notes ?? null,
  });
  if (error) mapRpcError(error);
  const row = Array.isArray(data) ? data[0] : data;
  return { status: row.status as string };
}

export async function ensureCommunitySubject(
  client: SupabaseClient,
  raw: unknown,
): Promise<{ subjectId: string; slug: string; created: boolean }> {
  assertAppWritesEnabled();
  const input = ensureCommunitySubjectSchema.parse(raw);
  const { data, error } = await client.rpc("admin_ensure_community_subject", {
    p_user_id: input.userId,
    p_slug: input.slug ?? null,
  });
  if (error) mapRpcError(error);
  const row = Array.isArray(data) ? data[0] : data;
  return {
    subjectId: row.subject_id as string,
    slug: row.slug as string,
    created: Boolean(row.created),
  };
}

export async function bindSubjectTcgCard(
  client: SupabaseClient,
  raw: unknown,
): Promise<{ linkId: string }> {
  assertAppWritesEnabled();
  const input = bindSubjectCardSchema.parse(raw);
  const { data, error } = await client.rpc("admin_bind_subject_tcg_card", {
    p_subject_id: input.subjectId,
    p_tcg_card_id: input.tcgCardId,
  });
  if (error) mapRpcError(error);
  const row = Array.isArray(data) ? data[0] : data;
  return { linkId: row.link_id as string };
}

export async function registerPermissionEvidence(
  client: SupabaseClient,
  input: {
    permissionId: string;
    storagePath: string;
    contentType: string;
    byteSize: number;
  },
): Promise<{ evidenceId: string }> {
  assertAppWritesEnabled();
  const { data, error } = await client.rpc(
    "admin_register_permission_evidence",
    {
      p_permission_id: input.permissionId,
      p_storage_path: input.storagePath,
      p_content_type: input.contentType,
      p_byte_size: input.byteSize,
    },
  );
  if (error) mapRpcError(error);
  const row = Array.isArray(data) ? data[0] : data;
  return { evidenceId: row.evidence_id as string };
}
