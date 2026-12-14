import { describe, expect, it } from "vitest";
import {
  assertNoForbiddenPublicTcgFields,
  resolveTcgOwnerUiMode,
  TCG_PUBLIC_IDENTITY_FIELDS,
  type TcgOwnerCardState,
} from "../domain/participation";
import { setTcgParticipationInputSchema } from "../schemas/participation";
import { toIdentityPreviewCard } from "../server/preview-model";
import { TCG_FIXTURE_ART } from "../fixtures/artwork";

function baseState(
  overrides: Partial<TcgOwnerCardState> = {},
): TcgOwnerCardState {
  return {
    participates: false,
    consentedAt: null,
    withdrawnAt: null,
    isDiscoverable: false,
    cardId: null,
    cardStatus: null,
    cosmeticLevel: null,
    serialLabel: null,
    editionSlug: null,
    editionDisplayName: null,
    rarityTier: "common",
    editionActive: true,
    displayName: "Aarav Kole",
    handle: "aarav_kole",
    gameName: "BGMI",
    primaryRole: "Entry fragger",
    regionCode: "india",
    avatarPath: null,
    ...overrides,
  };
}

describe("P30.1-E2 participation domain", () => {
  it("requires an explicit boolean and rejects mass assignment", () => {
    expect(
      setTcgParticipationInputSchema.parse({ participates: true }),
    ).toEqual({ participates: true });
    expect(
      setTcgParticipationInputSchema.safeParse({
        participates: true,
        user_id: "other",
      }).success,
    ).toBe(false);
  });

  it("resolves owner UI modes for the consent matrix", () => {
    expect(resolveTcgOwnerUiMode(baseState())).toBe("not_enabled");
    expect(
      resolveTcgOwnerUiMode(baseState({ participates: true })),
    ).toBe("enabled_no_card");
    expect(
      resolveTcgOwnerUiMode(
        baseState({
          participates: true,
          cardId: "c1",
          cardStatus: "active",
          isDiscoverable: false,
        }),
      ),
    ).toBe("private_preview");
    expect(
      resolveTcgOwnerUiMode(
        baseState({
          participates: true,
          cardId: "c1",
          cardStatus: "active",
          isDiscoverable: true,
        }),
      ),
    ).toBe("public_ready");
    expect(
      resolveTcgOwnerUiMode(
        baseState({
          participates: true,
          cardId: "c1",
          cardStatus: "active",
          editionActive: false,
        }),
      ),
    ).toBe("edition_unavailable");
  });

  it("builds identity preview without combat stats", () => {
    const card = toIdentityPreviewCard(
      baseState({
        participates: true,
        cardId: "c1",
        cardStatus: "active",
        cosmeticLevel: 1,
        serialLabel: "FX-SI-ABCD1234",
        editionDisplayName: "Identity v1",
      }),
      { resolvedAvatarUrl: null, ownershipReviewed: true },
    );
    expect(card).not.toBeNull();
    expect(card?.family).toBe("identity");
    expect(card?.activityLevel).toBe(1);
    expect(card?.artworkSrc).toBe(TCG_FIXTURE_ART.aarav);
    expect("atk" in (card as object)).toBe(false);
  });

  it("keeps public allowlist free of forbidden keys", () => {
    expect(TCG_PUBLIC_IDENTITY_FIELDS).toContain("handle");
    expect(TCG_PUBLIC_IDENTITY_FIELDS).not.toContain("email");
    expect(
      assertNoForbiddenPublicTcgFields({
        handle: "x",
        displayName: "X",
      }),
    ).toBe(true);
    expect(
      assertNoForbiddenPublicTcgFields({
        handle: "x",
        email: "x@y.z",
      }),
    ).toBe(false);
  });
});
