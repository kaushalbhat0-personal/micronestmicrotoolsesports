import type { TcgRarity } from "./rarity";

/**
 * Player Identity Card view model.
 * Represents community identity / collection ownership — never combat power.
 * Intentionally omits ATK / DEF / HP / ability combat fields.
 */
export type IdentityCardViewModel = {
  readonly family: "identity";
  readonly rarity: TcgRarity;
  readonly displayName: string;
  readonly handle: string;
  readonly game: string;
  readonly role: string;
  readonly region: string;
  readonly edition: string;
  /** Cosmetic activity level only — not skill or rank. */
  readonly activityLevel?: number | undefined;
  readonly ownershipReviewed?: boolean | undefined;
  readonly curatedSeal?: boolean | undefined;
  readonly serialLabel?: string | undefined;
  readonly seriesLabel?: string | undefined;
  /** Local / approved public path only (no arbitrary remotes). */
  readonly artworkSrc: string;
  readonly artworkAlt: string;
};

/** Runtime guard: identity payloads must never carry combat keys. */
const FORBIDDEN_IDENTITY_COMBAT_KEYS = [
  "atk",
  "def",
  "hp",
  "attack",
  "defense",
  "abilityName",
  "abilityText",
  "cost",
] as const;

export function assertNoCombatStatsOnIdentity(
  payload: Record<string, unknown>,
): boolean {
  for (const key of FORBIDDEN_IDENTITY_COMBAT_KEYS) {
    if (Object.prototype.hasOwnProperty.call(payload, key)) {
      return false;
    }
  }
  return true;
}

export function isIdentityCardViewModel(
  value: unknown,
): value is IdentityCardViewModel {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const row = value as Record<string, unknown>;
  if (row.family !== "identity") {
    return false;
  }
  return (
    typeof row.displayName === "string" &&
    typeof row.handle === "string" &&
    typeof row.game === "string" &&
    typeof row.role === "string" &&
    typeof row.region === "string" &&
    typeof row.edition === "string" &&
    typeof row.artworkSrc === "string" &&
    typeof row.artworkAlt === "string" &&
    assertNoCombatStatsOnIdentity(row)
  );
}
