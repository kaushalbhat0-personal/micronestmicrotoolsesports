/**
 * Static Storage authorization matrix for P30.2-B collectibles evidence paths.
 * Evaluates the product path predicate + actor rules encoded in migration B.
 * Does not call production Storage HTTP. Does not apply migrations.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildCollectibleEvidenceObjectPath,
  isCollectiblesEvidenceObjectPath,
} from "../server/evidence-path";

const MIG = readFileSync(
  path.join(
    process.cwd(),
    "supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql",
  ),
  "utf8",
);

const SUBJECT = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";
const PERMISSION = "11111111-2222-3333-4444-555555555555";
const OWNER_UID = "99999999-8888-7777-6666-555555555555";
const OTHER_UID = "00000000-0000-0000-0000-000000000099";

const PERMITTED = buildCollectibleEvidenceObjectPath({
  subjectId: SUBJECT,
  permissionId: PERMISSION,
  fileName: "consent-scan.pdf",
});

type Actor = "anon" | "non_admin" | "super_admin";

/**
 * Permissive OR of foundation owner policies + B collectibles admin policies
 * for a session JWT (anon has no authenticated policies).
 */
function storageDecision(input: {
  actor: Actor;
  objectName: string;
  sessionUid: string | null;
}): boolean {
  const { actor, objectName, sessionUid } = input;
  if (actor === "anon" || sessionUid === null) return false;

  const first = objectName.split("/")[0] ?? "";
  const ownerOk = first === sessionUid;
  const evidenceOk = isCollectiblesEvidenceObjectPath(objectName);
  const isSuperAdmin = actor === "super_admin";

  if (ownerOk) return true;
  if (evidenceOk && isSuperAdmin) return true;
  return false;
}

describe("P30.2-B collectibles evidence Storage path policy (static)", () => {
  it("migration encodes exact-path helper and does not use unrestricted collectibles folder gate", () => {
    expect(MIG).toContain(
      "private_verification_is_collectibles_evidence_path",
    );
    expect(MIG).toContain(
      "and public.private_verification_is_collectibles_evidence_path(name)",
    );
    expect(MIG).not.toMatch(
      /\(storage\.foldername\(name\)\)\[1\]\s*=\s*'collectibles'/,
    );
  });

  it("does not drop or rewrite owner-path Storage policies", () => {
    expect(MIG).not.toMatch(
      /drop policy if exists "private-verification owner /i,
    );
    expect(MIG).not.toMatch(/create policy "private-verification owner /i);
  });

  it("does not alter bucket privacy", () => {
    expect(MIG).not.toMatch(/update\s+storage\.buckets/i);
    expect(MIG).not.toMatch(/alter\s+table\s+storage\.buckets/i);
  });

  it("excludes B1 import objects", () => {
    expect(MIG).not.toContain("admin_apply_historical_csv_import");
    expect(MIG).not.toContain("collectible_import_batches");
  });

  it("accepts product evidence paths and rejects alternate shapes", () => {
    expect(isCollectiblesEvidenceObjectPath(PERMITTED)).toBe(true);

    const denied = [
      "collectibles/",
      "collectibles/only-one-segment.pdf",
      `collectibles/${SUBJECT}/file.pdf`,
      `collectibles/${SUBJECT}/${PERMISSION}/`,
      `collectibles/${SUBJECT}/${PERMISSION}/has space.pdf`,
      `collectibles/${SUBJECT}/${PERMISSION}/../escape.pdf`,
      `collectibles/${SUBJECT}/${PERMISSION}/nested/extra.pdf`,
      `${OWNER_UID}/collectibles/${SUBJECT}/${PERMISSION}/x.pdf`,
      `collectibles/${SUBJECT.toUpperCase()}/${PERMISSION}/x.pdf`,
      "public-avatars/whatever.png",
      `${OWNER_UID}/pending/evidence.png`,
      `collectibles/_b2_http_probe/x.png`,
      `collectibles/${SUBJECT}/not-a-permission/file.pdf`,
    ];
    for (const p of denied) {
      expect(isCollectiblesEvidenceObjectPath(p), p).toBe(false);
    }
  });

  it("matrix: existing owner-path access remains allowed for matching session uid", () => {
    const ownerPath = `${OWNER_UID}/_probe/harmless.png`;
    expect(
      storageDecision({
        actor: "non_admin",
        objectName: ownerPath,
        sessionUid: OWNER_UID,
      }),
    ).toBe(true);
    expect(
      storageDecision({
        actor: "super_admin",
        objectName: ownerPath,
        sessionUid: OWNER_UID,
      }),
    ).toBe(true);
  });

  it("matrix: Super Admin allowed on permitted evidence paths", () => {
    expect(
      storageDecision({
        actor: "super_admin",
        objectName: PERMITTED,
        sessionUid: OWNER_UID,
      }),
    ).toBe(true);
  });

  it("matrix: Super Admin denied outside permitted evidence paths", () => {
    const cases = [
      `collectibles/_b2_http_probe/x.png`,
      `collectibles/${SUBJECT}/note.pdf`,
      `collectibles/${SUBJECT}/not-a-permission/file.pdf`,
      `${OTHER_UID}/pending/file.png`,
    ];
    for (const objectName of cases) {
      expect(
        storageDecision({
          actor: "super_admin",
          objectName,
          sessionUid: OWNER_UID,
        }),
        objectName,
      ).toBe(false);
    }
  });

  it("matrix: anonymous denied for evidence and owner paths", () => {
    for (const objectName of [PERMITTED, `${OWNER_UID}/x.png`]) {
      expect(
        storageDecision({
          actor: "anon",
          objectName,
          sessionUid: null,
        }),
      ).toBe(false);
    }
  });

  it("matrix: non-admin denied for collectibles evidence", () => {
    expect(
      storageDecision({
        actor: "non_admin",
        objectName: PERMITTED,
        sessionUid: OTHER_UID,
      }),
    ).toBe(false);
    // First segment is collectibles — owner policy never matches even if
    // session uid equals a nested UUID segment.
    expect(
      storageDecision({
        actor: "non_admin",
        objectName: PERMITTED,
        sessionUid: SUBJECT,
      }),
    ).toBe(false);
  });

  it("matrix: unauthorized deletion and cross-user access denied", () => {
    expect(
      storageDecision({
        actor: "non_admin",
        objectName: `${OTHER_UID}/secret.png`,
        sessionUid: OWNER_UID,
      }),
    ).toBe(false);
    expect(
      storageDecision({
        actor: "non_admin",
        objectName: PERMITTED,
        sessionUid: OWNER_UID,
      }),
    ).toBe(false);
  });
});
