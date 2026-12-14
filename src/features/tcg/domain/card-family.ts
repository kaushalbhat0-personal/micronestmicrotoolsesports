// Two related but distinct FRAGIX TCG card families (P30.1-D / P30.1-E).

export const TCG_CARD_FAMILIES = ["identity", "game"] as const;

export type TcgCardFamily = (typeof TCG_CARD_FAMILIES)[number];

export const TCG_GAME_CARD_TYPES = [
  "character",
  "tactical",
  "support",
  "event",
] as const;

export type TcgGameCardType = (typeof TCG_GAME_CARD_TYPES)[number];

export function isTcgCardFamily(value: string): value is TcgCardFamily {
  return (TCG_CARD_FAMILIES as readonly string[]).includes(value);
}

export function isTcgGameCardType(value: string): value is TcgGameCardType {
  return (TCG_GAME_CARD_TYPES as readonly string[]).includes(value);
}

export function familyChipLabel(family: TcgCardFamily): string {
  return family === "identity" ? "Identity" : "Game";
}

export function gameTypeChipLabel(type: TcgGameCardType): string {
  switch (type) {
    case "character":
      return "Character";
    case "tactical":
      return "Tactical";
    case "support":
      return "Support";
    case "event":
      return "Event";
  }
}
