import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  COLLECTIBLE_PORTRAIT_PLACEHOLDER,
  splitHighlights,
  type CollectibleCardViewModel,
} from "../domain/card-model";
import {
  COLLECTIBLE_GALLERY_FILTER_ALL,
  defaultCollectibleGalleryFilters,
  filterCollectibleCards,
} from "../domain/gallery-filter";
import {
  HISTORICAL_DATASET_FILENAME,
  validateHistoricalCsv,
} from "../domain/import-csv";
import { normalizeDisplayName } from "../domain/normalize";

const DATASET = path.join(
  process.cwd(),
  "docs/product-development/P30-tcg/datasets",
  HISTORICAL_DATASET_FILENAME,
);

function cardsFromImportedDataset(): CollectibleCardViewModel[] {
  const content = readFileSync(DATASET, "utf8");
  const report = validateHistoricalCsv(content);
  expect(report.validRowCount).toBe(65);

  return report.rows.map((row) => {
    const ign = row.ign;
    const slugBase = normalizeDisplayName(ign) ?? "player";
    return {
      slug: slugBase.replace(/\s+/g, "-"),
      ign,
      publicPlayerName: null,
      gameLabel: "BGMI / PUBG Mobile",
      eraLabel: row.raw.era || null,
      teamLabel: row.raw.current_or_last_team || null,
      signatureTitle: row.raw.signature_card_title || null,
      rarityLabel: row.raw.rarity_tier || null,
      highlights: splitHighlights(row.raw.career_highlights),
      achievements: [],
      stats: [],
      portraitSrc: COLLECTIBLE_PORTRAIT_PLACEHOLDER,
      portraitAlt: `Neutral portrait placeholder for ${ign}`,
      lifecycleStatus: "draft",
      verificationState: "imported_unverified",
      previewMode: "admin",
      draftBanner: true,
    } satisfies CollectibleCardViewModel;
  });
}

describe("P30.3.1 gallery filter (imported dataset)", () => {
  const cards = cardsFromImportedDataset();

  it("loads all 65 imported records as filterable cards", () => {
    expect(cards).toHaveLength(65);
  });

  it("exact IGN search returns only that player", () => {
    const filtered = filterCollectibleCards(cards, {
      ...defaultCollectibleGalleryFilters(),
      query: "MortaL",
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0]?.ign).toBe("MortaL");
  });

  it("case-insensitive search matches Gill and GiLL for needle gill", () => {
    const filtered = filterCollectibleCards(cards, {
      ...defaultCollectibleGalleryFilters(),
      query: "gill",
    });
    const igns = filtered.map((c) => c.ign).sort();
    expect(igns).toEqual(["GiLL", "Gill"]);
    expect(filtered).toHaveLength(2);
  });

  it("partial search matches signature titles", () => {
    const filtered = filterCollectibleCards(cards, {
      ...defaultCollectibleGalleryFilters(),
      query: "flank",
    });
    expect(filtered.length).toBeGreaterThanOrEqual(1);
    expect(
      filtered.every(
        (c) =>
          c.ign.toLowerCase().includes("flank") ||
          (c.signatureTitle ?? "").toLowerCase().includes("flank") ||
          c.highlights.some((h) => h.toLowerCase().includes("flank")),
      ),
    ).toBe(true);
  });

  it("no-result search returns empty and count 0", () => {
    const filtered = filterCollectibleCards(cards, {
      ...defaultCollectibleGalleryFilters(),
      query: "zzznomatchxyz",
    });
    expect(filtered).toHaveLength(0);
  });

  it("clearing search restores all eligible records", () => {
    const narrowed = filterCollectibleCards(cards, {
      ...defaultCollectibleGalleryFilters(),
      query: "gill",
    });
    expect(narrowed).toHaveLength(2);

    const cleared = filterCollectibleCards(cards, defaultCollectibleGalleryFilters());
    expect(cleared).toHaveLength(65);
  });

  it("Game filter restricts to matching gameLabel", () => {
    const filtered = filterCollectibleCards(cards, {
      ...defaultCollectibleGalleryFilters(),
      game: "BGMI / PUBG Mobile",
    });
    expect(filtered).toHaveLength(65);
    expect(
      filtered.every((c) => c.gameLabel === "BGMI / PUBG Mobile"),
    ).toBe(true);

    const none = filterCollectibleCards(cards, {
      ...defaultCollectibleGalleryFilters(),
      game: "Not A Real Game",
    });
    expect(none).toHaveLength(0);
  });

  it("Era filter restricts to matching eraLabel", () => {
    const era = cards.find((c) => c.eraLabel)?.eraLabel;
    expect(era).toBeTruthy();
    const filtered = filterCollectibleCards(cards, {
      ...defaultCollectibleGalleryFilters(),
      era: era!,
    });
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((c) => c.eraLabel === era)).toBe(true);
    expect(filtered.length).toBeLessThan(65);
  });

  it("Rarity filter restricts to matching rarityLabel", () => {
    const rarity = "Mythic Icon";
    const filtered = filterCollectibleCards(cards, {
      ...defaultCollectibleGalleryFilters(),
      rarity,
    });
    expect(filtered.length).toBeGreaterThan(0);
    expect(filtered.every((c) => c.rarityLabel === rarity)).toBe(true);
    expect(filtered.length).toBeLessThan(65);
  });

  it("combined filters AND together with search", () => {
    const filtered = filterCollectibleCards(cards, {
      query: "gill",
      game: "BGMI / PUBG Mobile",
      era: COLLECTIBLE_GALLERY_FILTER_ALL,
      rarity: "Epic",
    });
    expect(filtered.map((c) => c.ign)).toEqual(["Gill"]);
    expect(filtered).toHaveLength(1);
  });

  it("result counts match filtered array length for gill", () => {
    const filtered = filterCollectibleCards(cards, {
      ...defaultCollectibleGalleryFilters(),
      query: "GILL",
    });
    expect(filtered.length).toBe(2);
  });
});
