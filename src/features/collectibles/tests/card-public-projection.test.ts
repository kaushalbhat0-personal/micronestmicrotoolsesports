import { describe, expect, it } from "vitest";
import {
  assertNoPrivateCardFields,
  COLLECTIBLE_CARD_PUBLIC_DENYLIST,
  COLLECTIBLE_PORTRAIT_PLACEHOLDER,
  splitHighlights,
} from "../domain/card-model";
import { toAdminPreviewCard, type HistoricalAdminRow } from "../server/card-query";
import { PUBLIC_PROJECTION_COLUMNS } from "@/features/player-profile/domain/public-projection";

const sample: HistoricalAdminRow = {
  historicalPlayerId: "11111111-1111-1111-1111-111111111111",
  subjectId: "22222222-2222-2222-2222-222222222222",
  slug: "mortal",
  displayName: "MortaL",
  realName: "Secret Name",
  status: "draft",
  verificationState: "imported_unverified",
  primaryGameKey: "bgmi",
  eraLabel: "2018-2020",
  proposedRarityTier: "Legend",
  signatureCardTitle: "The IGL",
  currentOrLastTeam: "Team X",
  primaryRole: "IGL",
  shortBio: "Highlight one | Highlight two",
  updatedAt: new Date().toISOString(),
  claimCount: 3,
  unverifiedClaimCount: 3,
  openDuplicateReviews: 0,
  likenessApprovedCount: 0,
};

describe("Collectible card public projection", () => {
  it("admin preview omits real name and private ids from view model fields used on card", () => {
    const card = toAdminPreviewCard(sample);
    expect(card.ign).toBe("MortaL");
    expect(card.publicPlayerName).toBeNull();
    expect(card.draftBanner).toBe(true);
    expect(card.portraitSrc).toBe(COLLECTIBLE_PORTRAIT_PLACEHOLDER);
    expect(card.previewMode).toBe("admin");
    const serialized = JSON.parse(JSON.stringify(card)) as Record<string, unknown>;
    expect(serialized).not.toHaveProperty("realName");
    expect(serialized).not.toHaveProperty("real_name");
    expect(serialized).not.toHaveProperty("date_of_birth");
    expect(serialized).not.toHaveProperty("striking_rating");
    expect(serialized).not.toHaveProperty("historicalPlayerId");
    expect(serialized).not.toHaveProperty("subjectId");
  });

  it("denylist stays disjoint from player-profile public projection freeze", () => {
    for (const field of COLLECTIBLE_CARD_PUBLIC_DENYLIST) {
      expect(PUBLIC_PROJECTION_COLUMNS).not.toContain(field);
    }
  });

  it("assertNoPrivateCardFields throws on leaked keys", () => {
    expect(() =>
      assertNoPrivateCardFields({ ign: "x", real_name: "nope" }),
    ).toThrow(/real_name/);
  });

  it("splitHighlights caps and trims", () => {
    expect(splitHighlights("a | b • c\nd | e | f")).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
  });
});
