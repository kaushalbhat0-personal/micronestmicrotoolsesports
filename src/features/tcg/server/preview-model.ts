import { isShareablePortraitUrl } from "@/lib/share-kit/portrait";
import type { IdentityCardViewModel } from "../domain/identity-card";
import type { TcgOwnerCardState } from "../domain/participation";
import { isTcgRarity, type TcgRarity } from "../domain/rarity";
import { TCG_FIXTURE_ART } from "../fixtures/artwork";

function isSafePreviewArtworkUrl(url: string | null): url is string {
  if (!url) {
    return false;
  }
  if (url.startsWith("/assets/tcg/fixtures/")) {
    return true;
  }
  return isShareablePortraitUrl(url);
}

function toRarity(tier: string | null): TcgRarity {
  if (tier && isTcgRarity(tier)) {
    return tier;
  }
  return "common";
}

/**
 * Map owner TCG state into the E1 IdentityCard visual model for private preview.
 * Uses resolved public-avatars URL when available; otherwise a local fixture
 * (never an arbitrary remote URL).
 */
export function toIdentityPreviewCard(
  state: TcgOwnerCardState,
  options: {
    readonly resolvedAvatarUrl: string | null;
    readonly ownershipReviewed?: boolean | undefined;
  },
): IdentityCardViewModel | null {
  if (!state.participates || state.cardId === null || !state.displayName || !state.handle) {
    return null;
  }
  if (state.cardStatus !== "active" || state.editionActive === false) {
    return null;
  }

  const handle = state.handle.startsWith("@")
    ? state.handle
    : `@${state.handle}`;

  const artworkSrc = isSafePreviewArtworkUrl(options.resolvedAvatarUrl)
    ? options.resolvedAvatarUrl
    : TCG_FIXTURE_ART.aarav;

  return {
    family: "identity",
    rarity: toRarity(state.rarityTier),
    displayName: state.displayName,
    handle,
    game: state.gameName ?? "—",
    role: state.primaryRole ?? "—",
    region: state.regionCode ?? "—",
    edition: state.editionDisplayName ?? "Identity v1",
    activityLevel: state.cosmeticLevel ?? 1,
    ownershipReviewed: options.ownershipReviewed === true,
    serialLabel: state.serialLabel ?? undefined,
    seriesLabel: "Series 01",
    artworkSrc,
    artworkAlt: `Identity card preview for ${state.displayName}`,
  };
}
