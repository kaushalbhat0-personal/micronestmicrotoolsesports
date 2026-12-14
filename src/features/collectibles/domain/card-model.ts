import { COLLECTIBLES_PRIVATE_FIELD_DENYLIST } from "./types";

export const COLLECTIBLE_PORTRAIT_PLACEHOLDER =
  "/assets/collectibles/portrait-placeholder.svg";

export type CollectibleCardPreviewMode = "admin" | "public";

export type CollectibleCardStat = {
  label: string;
  value: string;
  approximate: true;
};

export type CollectibleCardViewModel = {
  slug: string;
  ign: string;
  /** Public legal name only when display is permitted; otherwise null. */
  publicPlayerName: string | null;
  gameLabel: string;
  eraLabel: string | null;
  teamLabel: string | null;
  signatureTitle: string | null;
  rarityLabel: string | null;
  highlights: string[];
  achievements: string[];
  stats: CollectibleCardStat[];
  portraitSrc: string;
  portraitAlt: string;
  lifecycleStatus: string;
  verificationState: string;
  previewMode: CollectibleCardPreviewMode;
  draftBanner: boolean;
};

/** Keys forbidden on any public collectibles API / card serialization. */
export const COLLECTIBLE_CARD_PUBLIC_DENYLIST = [
  ...COLLECTIBLES_PRIVATE_FIELD_DENYLIST,
  "dob",
  "date_of_birth",
  "real_name",
  "striking_rating",
  "survival_rating",
  "igling_rating",
  "clutch_rating",
  "legacy_impact_rating",
  "curator_notes",
  "source_player_id",
] as const;

export function assertNoPrivateCardFields(
  payload: Record<string, unknown>,
): void {
  for (const key of COLLECTIBLE_CARD_PUBLIC_DENYLIST) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      throw new Error(`Private collectibles field leaked: ${key}`);
    }
  }
}

export function splitHighlights(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/[|•\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
}
