// P30.1-D six-tier rarity — cosmetic scarcity language only.
// Never implies verification, skill, ranking, transferability, or blockchain.

export const TCG_RARITIES = [
  "common",
  "uncommon",
  "rare",
  "epic",
  "legendary",
  "exclusive",
] as const;

export type TcgRarity = (typeof TCG_RARITIES)[number];

export type TcgRarityVisual = {
  readonly id: TcgRarity;
  /** Accessible label shown in UI (text, not colour-only). */
  readonly label: string;
  /** Short non-verification description for tooltips / docs. */
  readonly note: string;
  /** CSS modifier class suffix under `.tcg-r-*`. */
  readonly className: string;
};

export const TCG_RARITY_VISUALS: Readonly<Record<TcgRarity, TcgRarityVisual>> = {
  common: {
    id: "common",
    label: "Common",
    note: "Matte graphite + saffron hairline",
    className: "tcg-r-common",
  },
  uncommon: {
    id: "uncommon",
    label: "Uncommon",
    note: "Silver + teal gem/edge",
    className: "tcg-r-uncommon",
  },
  rare: {
    id: "rare",
    label: "Rare",
    note: "Violet energy + foil wash",
    className: "tcg-r-rare",
  },
  epic: {
    id: "epic",
    label: "Epic",
    note: "Crimson × saffron metal",
    className: "tcg-r-epic",
  },
  legendary: {
    id: "legendary",
    label: "Legendary",
    note: "Gold prestige frame",
    className: "tcg-r-legendary",
  },
  exclusive: {
    id: "exclusive",
    label: "Exclusive",
    note: "Cyan dual-rail + corners",
    className: "tcg-r-exclusive",
  },
};

export function isTcgRarity(value: string): value is TcgRarity {
  return (TCG_RARITIES as readonly string[]).includes(value);
}

export function getRarityVisual(rarity: TcgRarity): TcgRarityVisual {
  return TCG_RARITY_VISUALS[rarity];
}

export function rarityLabel(rarity: TcgRarity): string {
  return TCG_RARITY_VISUALS[rarity].label;
}
