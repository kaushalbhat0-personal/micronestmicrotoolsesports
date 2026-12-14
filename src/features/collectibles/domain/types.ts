export const HISTORICAL_PLAYER_STATUSES = [
  "draft",
  "under_review",
  "approved",
  "published",
  "retired",
] as const;

export type HistoricalPlayerStatus = (typeof HISTORICAL_PLAYER_STATUSES)[number];

export const LIKENESS_SCOPES = [
  "name",
  "likeness",
  "artwork",
  "tribute_publication",
] as const;

export type LikenessScope = (typeof LIKENESS_SCOPES)[number];

export const LIKENESS_PERMISSION_STATUSES = [
  "draft",
  "approved",
  "expired",
  "revoked",
  "denied",
] as const;

export type LikenessPermissionStatus =
  (typeof LIKENESS_PERMISSION_STATUSES)[number];

export const PERMITTED_CHANNELS = [
  "in_app",
  "png_export",
  "marketing_gallery",
  "public_detail",
] as const;

export type PermittedChannel = (typeof PERMITTED_CHANNELS)[number];

export const SUBJECT_KINDS = ["community", "historical"] as const;
export type SubjectKind = (typeof SUBJECT_KINDS)[number];

/** Fields that must never appear on any public collectibles surface in P30.2-B. */
export const COLLECTIBLES_PRIVATE_FIELD_DENYLIST = [
  "email",
  "user_id",
  "subject_id",
  "historical_player_id",
  "permission_id",
  "storage_path",
  "storage_bucket",
  "curator_notes",
  "decision_notes",
  "reviewer_notes",
  "consented_at",
  "withdrawn_at",
  "intent",
  "game_user_id",
  "claimed_game_user_id",
  "evidence",
] as const;

export type HistoricalPlayerListItem = {
  historicalPlayerId: string;
  displayName: string;
  normalizedDisplayName: string;
  status: HistoricalPlayerStatus;
  subjectId: string;
  slug: string;
  primaryGameKey: string | null;
  updatedAt: string;
};

export type DuplicateCandidate = {
  historicalPlayerId: string;
  displayName: string;
  normalizedDisplayName: string;
  status: string;
};
