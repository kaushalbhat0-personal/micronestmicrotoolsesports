import { describe, expect, it } from "vitest";
import {
  assertNoCombatStatsOnIdentity,
  isIdentityCardViewModel,
  type IdentityCardViewModel,
} from "../domain/identity-card";
import { isGameCardViewModel } from "../domain/game-card";
import { IDENTITY_CARD_FIXTURES } from "../fixtures/identity-cards";
import { GAME_CARD_FIXTURES } from "../fixtures/game-cards";
import { TCG_FIXTURE_ART } from "../fixtures/artwork";

describe("Identity card domain — no combat stats", () => {
  it("accepts valid identity fixtures", () => {
    for (const card of IDENTITY_CARD_FIXTURES) {
      expect(isIdentityCardViewModel(card)).toBe(true);
      expect(isGameCardViewModel(card)).toBe(false);
    }
  });

  it("rejects payloads that include combat keys", () => {
    const poisoned = {
      ...IDENTITY_CARD_FIXTURES[0],
      atk: 99,
    } as Record<string, unknown>;
    expect(assertNoCombatStatsOnIdentity(poisoned)).toBe(false);
    expect(isIdentityCardViewModel(poisoned)).toBe(false);
  });

  it("requires identity family and core props", () => {
    const incomplete = {
      family: "identity",
      rarity: "common",
      displayName: "X",
    };
    expect(isIdentityCardViewModel(incomplete)).toBe(false);
  });

  it("builds a minimal valid identity without combat fields", () => {
    const card: IdentityCardViewModel = {
      family: "identity",
      rarity: "common",
      displayName: "Test",
      handle: "@test",
      game: "BGMI",
      role: "IGL",
      region: "India",
      edition: "v1",
      artworkSrc: TCG_FIXTURE_ART.aarav,
      artworkAlt: "Fixture",
    };
    expect(isIdentityCardViewModel(card)).toBe(true);
    // Compile-time: IdentityCardViewModel has no atk/def/hp — runtime mirror:
    expect(
      assertNoCombatStatsOnIdentity(card as unknown as Record<string, unknown>),
    ).toBe(true);
  });

  it("does not treat game fixtures as identity", () => {
    for (const card of GAME_CARD_FIXTURES) {
      expect(isIdentityCardViewModel(card)).toBe(false);
      expect(isGameCardViewModel(card)).toBe(true);
    }
  });

  it("uses local fixture artwork paths only", () => {
    for (const card of IDENTITY_CARD_FIXTURES) {
      expect(card.artworkSrc.startsWith("/assets/tcg/fixtures/")).toBe(true);
      expect(card.artworkSrc).not.toMatch(/^https?:\/\//);
    }
  });
});
