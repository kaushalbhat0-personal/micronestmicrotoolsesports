import { describe, expect, it } from "vitest";
import {
  canTransitionHistoricalStatus,
  permissionIsPubliclyEffective,
} from "../domain/lifecycle";
import {
  isValidCollectibleSlug,
  normalizeDisplayName,
} from "../domain/normalize";
import { COLLECTIBLES_PRIVATE_FIELD_DENYLIST } from "../domain/types";
import { buildCollectibleEvidenceObjectPath } from "../server/evidence-path";
import {
  COLLECTIBLES_CURATED_WRITES_ENABLED,
  COLLECTIBLES_WRITE_ENFORCEMENT,
} from "../server/flags";
import {
  createHistoricalPlayerSchema,
  upsertPermissionSchema,
} from "../schemas/admin";

describe("P30.2-B collectibles domain", () => {
  it("normalizes display names deterministically", () => {
    expect(normalizeDisplayName("  Mortal   God  ")).toBe("mortal god");
    expect(normalizeDisplayName("   ")).toBeNull();
  });

  it("validates collectible slugs", () => {
    expect(isValidCollectibleSlug("mortal-god")).toBe(true);
    expect(isValidCollectibleSlug("ab")).toBe(false);
    expect(isValidCollectibleSlug("Mortal")).toBe(false);
  });

  it("enforces historical lifecycle transitions", () => {
    expect(canTransitionHistoricalStatus("draft", "under_review")).toBe(true);
    expect(canTransitionHistoricalStatus("draft", "published")).toBe(false);
    expect(canTransitionHistoricalStatus("approved", "published")).toBe(true);
    expect(canTransitionHistoricalStatus("published", "approved")).toBe(false);
    expect(canTransitionHistoricalStatus("retired", "draft")).toBe(true);
  });

  it("treats expired and revoked permissions as not publicly effective", () => {
    expect(
      permissionIsPubliclyEffective({
        status: "approved",
        expiresAt: null,
        revokedAt: null,
      }),
    ).toBe(true);
    expect(
      permissionIsPubliclyEffective({
        status: "approved",
        expiresAt: "2020-01-01T00:00:00.000Z",
        revokedAt: null,
        now: new Date("2024-01-01T00:00:00.000Z"),
      }),
    ).toBe(false);
    expect(
      permissionIsPubliclyEffective({
        status: "approved",
        expiresAt: null,
        revokedAt: "2024-01-01T00:00:00.000Z",
      }),
    ).toBe(false);
    expect(
      permissionIsPubliclyEffective({
        status: "draft",
        expiresAt: null,
        revokedAt: null,
      }),
    ).toBe(false);
  });

  it("builds private evidence paths under collectibles/", () => {
    const subjectId = "11111111-1111-1111-1111-111111111111";
    const permissionId = "22222222-2222-2222-2222-222222222222";
    const path = buildCollectibleEvidenceObjectPath({
      subjectId,
      permissionId,
      fileName: "Consent Scan.PDF",
    });
    expect(path).toBe(
      `collectibles/${subjectId}/${permissionId}/consent-scan.pdf`,
    );
  });

  it("keeps private field denylist for public projections", () => {
    expect(COLLECTIBLES_PRIVATE_FIELD_DENYLIST).toEqual(
      expect.arrayContaining([
        "storage_path",
        "curator_notes",
        "decision_notes",
        "evidence",
        "email",
      ]),
    );
  });

  it("keeps app and DB write flags distinct", () => {
    expect(typeof COLLECTIBLES_CURATED_WRITES_ENABLED).toBe("boolean");
    expect(COLLECTIBLES_WRITE_ENFORCEMENT.applicationPreventsDirectRpc).toBe(
      false,
    );
    expect(COLLECTIBLES_WRITE_ENFORCEMENT.databasePreventsDirectRpc).toBe(true);
    expect(COLLECTIBLES_WRITE_ENFORCEMENT.databaseFlagTable).toBe(
      "collectibles_runtime",
    );
  });

  it("validates create and permission schemas", () => {
    expect(() =>
      createHistoricalPlayerSchema.parse({
        displayName: "Mortal",
        slug: "mortal-god",
      }),
    ).not.toThrow();
    expect(() =>
      createHistoricalPlayerSchema.parse({
        displayName: "Mortal",
        slug: "bad_slug",
      }),
    ).toThrow();
    expect(() =>
      upsertPermissionSchema.parse({
        subjectId: "11111111-1111-4111-8111-111111111111",
        scope: "name",
        permittedChannels: ["in_app"],
      }),
    ).not.toThrow();
  });
});
