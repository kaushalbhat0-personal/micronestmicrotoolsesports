import type { CollectibleCardViewModel } from "./card-model";

export type CollectibleGalleryFilters = {
  query: string;
  game: string;
  era: string;
  rarity: string;
};

export const COLLECTIBLE_GALLERY_FILTER_ALL = "all" as const;

export function defaultCollectibleGalleryFilters(): CollectibleGalleryFilters {
  return {
    query: "",
    game: COLLECTIBLE_GALLERY_FILTER_ALL,
    era: COLLECTIBLE_GALLERY_FILTER_ALL,
    rarity: COLLECTIBLE_GALLERY_FILTER_ALL,
  };
}

/** Concatenate fields intended for free-text search (case folded at match time). */
export function collectibleCardSearchBlob(
  card: CollectibleCardViewModel,
): string {
  return [
    card.ign,
    card.publicPlayerName ?? "",
    card.signatureTitle ?? "",
    card.teamLabel ?? "",
    card.gameLabel,
    card.eraLabel ?? "",
    card.rarityLabel ?? "",
    ...card.highlights,
  ]
    .join("\n")
    .toLowerCase();
}

export function filterCollectibleCards(
  cards: readonly CollectibleCardViewModel[],
  filters: CollectibleGalleryFilters,
): CollectibleCardViewModel[] {
  const needle = filters.query.trim().toLowerCase();

  const faceted = cards.filter((card) => {
    if (
      filters.game !== COLLECTIBLE_GALLERY_FILTER_ALL &&
      card.gameLabel !== filters.game
    ) {
      return false;
    }
    if (
      filters.era !== COLLECTIBLE_GALLERY_FILTER_ALL &&
      card.eraLabel !== filters.era
    ) {
      return false;
    }
    if (
      filters.rarity !== COLLECTIBLE_GALLERY_FILTER_ALL &&
      card.rarityLabel !== filters.rarity
    ) {
      return false;
    }
    return true;
  });

  if (!needle) return [...faceted];

  // Exact IGN match (case-insensitive) wins over highlight/title substring hits.
  const exactIgn = faceted.filter((card) => card.ign.toLowerCase() === needle);
  if (exactIgn.length > 0) return exactIgn;

  return faceted.filter((card) =>
    collectibleCardSearchBlob(card).includes(needle),
  );
}

export function uniqueSortedLabels(
  values: readonly (string | null | undefined)[],
): string[] {
  return [...new Set(values.filter((v): v is string => Boolean(v)))].sort(
    (a, b) => a.localeCompare(b),
  );
}
