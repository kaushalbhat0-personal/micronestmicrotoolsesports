/**
 * Canonical private evidence object path under private-verification.
 * Must stay aligned with
 * `public.private_verification_is_collectibles_evidence_path` in
 * `20261215000001_p30_2_b_collectible_subjects.sql`.
 */

/** Postgres UUID text form used in Storage object keys (lowercase). */
const UUID_SEGMENT =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

const SAFE_FILE = "[a-zA-Z0-9._-]+";

/** Exact evidence path shape (mirrors SQL immutable helper). */
export const COLLECTIBLES_EVIDENCE_PATH_REGEX = new RegExp(
  `^collectibles/${UUID_SEGMENT}/${UUID_SEGMENT}/${SAFE_FILE}$`,
);

export function isCollectiblesEvidenceObjectPath(objectName: string): boolean {
  return (
    COLLECTIBLES_EVIDENCE_PATH_REGEX.test(objectName) &&
    objectName.length >= 40 &&
    objectName.length <= 240
  );
}

export function buildCollectibleEvidenceObjectPath(input: {
  subjectId: string;
  permissionId: string;
  fileName: string;
}): string {
  const safeName = input.fileName
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  if (!safeName) {
    throw new Error("Invalid evidence file name.");
  }
  const path = `collectibles/${input.subjectId}/${input.permissionId}/${safeName}`;
  if (!isCollectiblesEvidenceObjectPath(path)) {
    throw new Error("Evidence path failed product path shape validation.");
  }
  return path;
}
