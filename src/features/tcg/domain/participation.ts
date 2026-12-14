/** TCG identity-card participation — separate from directory discoverability. */

export type TcgParticipationState = {
  readonly participates: boolean;
  readonly consentedAt: string | null;
  readonly withdrawnAt: string | null;
};

export type TcgOwnerCardState = {
  readonly participates: boolean;
  readonly consentedAt: string | null;
  readonly withdrawnAt: string | null;
  readonly isDiscoverable: boolean;
  readonly cardId: string | null;
  readonly cardStatus: string | null;
  readonly cosmeticLevel: number | null;
  readonly serialLabel: string | null;
  readonly editionSlug: string | null;
  readonly editionDisplayName: string | null;
  readonly rarityTier: string | null;
  readonly editionActive: boolean;
  readonly displayName: string | null;
  readonly handle: string | null;
  readonly gameName: string | null;
  readonly primaryRole: string | null;
  readonly regionCode: string | null;
  readonly avatarPath: string | null;
};

/** Safe public identity-card DTO (allowlist). No emails, intent, BGMI IDs, or UUIDs. */
export type TcgPublicIdentityCard = {
  readonly handle: string;
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly gameName: string | null;
  readonly primaryRole: string | null;
  readonly regionCode: string | null;
  readonly editionSlug: string;
  readonly editionDisplayName: string;
  readonly rarityTier: string;
  readonly cosmeticLevel: number;
  readonly serialLabel: string;
};

export const TCG_PUBLIC_IDENTITY_FIELDS = [
  "handle",
  "displayName",
  "avatarUrl",
  "gameName",
  "primaryRole",
  "regionCode",
  "editionSlug",
  "editionDisplayName",
  "rarityTier",
  "cosmeticLevel",
  "serialLabel",
] as const;

export const TCG_PUBLIC_FORBIDDEN_KEYS = [
  "email",
  "user_id",
  "userId",
  "card_id",
  "cardId",
  "player_kind",
  "team_situation",
  "game_user_id",
  "consented_at",
  "withdrawn_at",
  "participates",
  "is_discoverable",
] as const;

export function assertNoForbiddenPublicTcgFields(
  payload: Record<string, unknown>,
): boolean {
  for (const key of TCG_PUBLIC_FORBIDDEN_KEYS) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      return false;
    }
  }
  return true;
}

/**
 * Owner-facing visibility mode for the consent / preview UI.
 * Does not invent database lifecycle names for end users.
 */
export type TcgOwnerUiMode =
  | "not_enabled"
  | "enabled_no_card"
  | "private_preview"
  | "public_ready"
  | "edition_unavailable"
  | "card_inactive";

export function resolveTcgOwnerUiMode(state: TcgOwnerCardState): TcgOwnerUiMode {
  if (!state.participates) {
    return "not_enabled";
  }
  if (state.cardId === null) {
    return "enabled_no_card";
  }
  if (state.editionActive === false) {
    return "edition_unavailable";
  }
  if (state.cardStatus !== "active") {
    return "card_inactive";
  }
  if (state.isDiscoverable) {
    return "public_ready";
  }
  return "private_preview";
}
