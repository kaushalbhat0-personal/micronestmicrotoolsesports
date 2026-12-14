// Session-bound TCG participation + identity card operations (P30.1-E2).
// Call sites inject the authenticated owner client. Never accept user ids.
// Never import service_role or next/headers here.

import type { SupabaseClient } from "@supabase/supabase-js";
import { ensureAppUser } from "@/features/player-profile/server/ensure-app-user";
import {
  TcgEditionUnavailableError,
  TcgOperationError,
  TcgParticipationRequiredError,
  TcgProfileRequiredError,
  TcgSuspendedError,
  TcgUnauthenticatedError,
  TcgValidationError,
  TcgWritesDisabledError,
} from "../domain/errors";
import type {
  TcgOwnerCardState,
  TcgParticipationState,
  TcgPublicIdentityCard,
} from "../domain/participation";
import { assertNoForbiddenPublicTcgFields } from "../domain/participation";
import {
  setTcgParticipationInputSchema,
  type SetTcgParticipationInput,
} from "../schemas/participation";
import { TCG_IDENTITY_WRITES_ENABLED } from "./flags";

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
      throw new TcgUnauthenticatedError();
    }
    if (msg.includes("account not active")) {
      throw new TcgSuspendedError();
    }
    if (msg.includes("profile not found") || code === "02000") {
      throw new TcgProfileRequiredError();
    }
    if (msg.includes("tcg participation required")) {
      throw new TcgParticipationRequiredError();
    }
    if (msg.includes("tcg identity writes disabled")) {
      throw new TcgWritesDisabledError();
    }
    if (msg.includes("edition unavailable")) {
      throw new TcgEditionUnavailableError();
    }
    if (msg.includes("invalid input") || code === "22000") {
      throw new TcgValidationError();
    }
  }
  throw new TcgOperationError();
}

type OwnStateRow = {
  participates: boolean | null;
  consented_at: string | null;
  withdrawn_at: string | null;
  is_discoverable: boolean | null;
  card_id: string | null;
  card_status: string | null;
  cosmetic_level: number | null;
  serial_label: string | null;
  edition_slug: string | null;
  edition_display_name: string | null;
  rarity_tier: string | null;
  edition_active: boolean | null;
  display_name: string | null;
  handle: string | null;
  game_name: string | null;
  primary_role: string | null;
  region_code: string | null;
  avatar_path: string | null;
};

function toOwnerState(row: OwnStateRow | null | undefined): TcgOwnerCardState {
  if (!row) {
    return {
      participates: false,
      consentedAt: null,
      withdrawnAt: null,
      isDiscoverable: false,
      cardId: null,
      cardStatus: null,
      cosmeticLevel: null,
      serialLabel: null,
      editionSlug: null,
      editionDisplayName: null,
      rarityTier: null,
      editionActive: false,
      displayName: null,
      handle: null,
      gameName: null,
      primaryRole: null,
      regionCode: null,
      avatarPath: null,
    };
  }
  return {
    participates: row.participates === true,
    consentedAt: row.consented_at,
    withdrawnAt: row.withdrawn_at,
    isDiscoverable: row.is_discoverable === true,
    cardId: row.card_id,
    cardStatus: row.card_status,
    cosmeticLevel: row.cosmetic_level,
    serialLabel: row.serial_label,
    editionSlug: row.edition_slug,
    editionDisplayName: row.edition_display_name,
    rarityTier: row.rarity_tier,
    editionActive: row.edition_active === true,
    displayName: row.display_name,
    handle: row.handle,
    gameName: row.game_name,
    primaryRole: row.primary_role,
    regionCode: row.region_code,
    avatarPath: row.avatar_path,
  };
}

export async function getOwnTcgCardState(
  client: SupabaseClient,
): Promise<TcgOwnerCardState> {
  const {
    data: { user },
    error: userError,
  } = await client.auth.getUser();
  if (userError || !user) {
    throw new TcgUnauthenticatedError();
  }

  const { data, error } = await client.rpc("get_own_tcg_card_state");
  if (error) {
    mapRpcError(error);
  }
  const rows = (data ?? []) as OwnStateRow[];
  return toOwnerState(rows[0]);
}

export async function setTcgParticipation(
  client: SupabaseClient,
  input: SetTcgParticipationInput,
): Promise<TcgParticipationState> {
  if (!TCG_IDENTITY_WRITES_ENABLED) {
    throw new TcgWritesDisabledError();
  }
  const parsed = setTcgParticipationInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new TcgValidationError();
  }

  await ensureAppUser(client);

  const { data, error } = await client.rpc("set_tcg_card_participation", {
    p_value: parsed.data.participates,
  });
  if (error) {
    mapRpcError(error);
  }
  const row = (data as Array<{
    user_id: string;
    participates: boolean;
    consented_at: string | null;
    withdrawn_at: string | null;
    updated_at: string;
  }> | null)?.[0];
  if (!row) {
    throw new TcgOperationError();
  }
  return {
    participates: row.participates,
    consentedAt: row.consented_at,
    withdrawnAt: row.withdrawn_at,
  };
}

export async function mintOrActivateStandardIdentityCard(
  client: SupabaseClient,
): Promise<{
  cardId: string;
  serialLabel: string;
  status: string;
  level: number;
  editionSlug: string;
}> {
  if (!TCG_IDENTITY_WRITES_ENABLED) {
    throw new TcgWritesDisabledError();
  }
  await ensureAppUser(client);

  const { data, error } = await client.rpc(
    "mint_or_activate_standard_identity_card",
  );
  if (error) {
    mapRpcError(error);
  }
  const row = (data as Array<{
    card_id: string;
    user_id: string;
    edition_slug: string;
    status: string;
    level: number;
    serial_label: string;
  }> | null)?.[0];
  if (!row) {
    throw new TcgOperationError();
  }
  return {
    cardId: row.card_id,
    serialLabel: row.serial_label,
    status: row.status,
    level: row.level,
    editionSlug: row.edition_slug,
  };
}

type PublicRow = {
  handle: string;
  display_name: string;
  avatar_url: string | null;
  game_name: string | null;
  primary_role: string | null;
  region_code: string | null;
  edition_slug: string;
  edition_display_name: string;
  rarity_tier: string;
  cosmetic_level: number;
  serial_label: string;
};

export async function getPublicTcgIdentityCard(
  client: SupabaseClient,
  handle: string,
): Promise<TcgPublicIdentityCard | null> {
  const trimmed = handle.trim();
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(trimmed)) {
    return null;
  }
  const { data, error } = await client.rpc("get_public_tcg_identity_card", {
    p_handle: trimmed,
  });
  if (error) {
    throw new TcgOperationError();
  }
  const row = (data as PublicRow[] | null)?.[0];
  if (!row) {
    return null;
  }
  const mapped: TcgPublicIdentityCard = {
    handle: row.handle,
    displayName: row.display_name,
    avatarUrl: row.avatar_url,
    gameName: row.game_name,
    primaryRole: row.primary_role,
    regionCode: row.region_code,
    editionSlug: row.edition_slug,
    editionDisplayName: row.edition_display_name,
    rarityTier: row.rarity_tier,
    cosmeticLevel: row.cosmetic_level,
    serialLabel: row.serial_label,
  };
  if (
    !assertNoForbiddenPublicTcgFields(
      mapped as unknown as Record<string, unknown>,
    )
  ) {
    throw new TcgOperationError("Public TCG payload failed allowlist guard");
  }
  return mapped;
}
