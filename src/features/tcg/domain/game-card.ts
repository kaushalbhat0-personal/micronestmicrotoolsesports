import type { TcgGameCardType } from "./card-family";
import type { TcgRarity } from "./rarity";

/**
 * Playable Game Card view model (future TCG face).
 * Combat values are fictional visual placeholders until rules design exists.
 */
export type GameCardViewModel = {
  readonly family: "game";
  readonly cardType: TcgGameCardType;
  readonly rarity: TcgRarity;
  readonly name: string;
  readonly roleOrSubtype: string;
  /** Mana / deploy cost placeholder. */
  readonly cost: number;
  readonly abilityName: string;
  /** Must remain clearly placeholder copy in fixtures. */
  readonly abilityText: string;
  readonly atk?: number | undefined;
  readonly def?: number | undefined;
  readonly hp?: number | undefined;
  readonly faction?: string | undefined;
  readonly collectionNumber?: string | undefined;
  readonly seriesLabel?: string | undefined;
  readonly artworkSrc: string;
  readonly artworkAlt: string;
};

export function isGameCardViewModel(value: unknown): value is GameCardViewModel {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const row = value as Record<string, unknown>;
  return (
    row.family === "game" &&
    typeof row.cardType === "string" &&
    typeof row.name === "string" &&
    typeof row.roleOrSubtype === "string" &&
    typeof row.cost === "number" &&
    typeof row.abilityName === "string" &&
    typeof row.abilityText === "string" &&
    typeof row.artworkSrc === "string" &&
    typeof row.artworkAlt === "string"
  );
}

export function gameCardShowsCombatRail(card: GameCardViewModel): boolean {
  return (
    typeof card.atk === "number" ||
    typeof card.def === "number" ||
    typeof card.hp === "number"
  );
}
