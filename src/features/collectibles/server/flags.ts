/**
 * Application early gate for curated collectibles writes (P30.2-B / B1).
 * Does NOT block direct authenticated RPCs — DB `collectibles_runtime.curated_writes_enabled` does.
 *
 * Admin queue/import *reads* use `collectibles_assert_curated_reader` (Super Admin only)
 * and remain available when the DB write kill switch is off.
 */
export const COLLECTIBLES_CURATED_WRITES_ENABLED: boolean = true;

export const COLLECTIBLES_WRITE_ENFORCEMENT = {
  applicationFlag: "COLLECTIBLES_CURATED_WRITES_ENABLED",
  databaseFlagTable: "collectibles_runtime",
  /** Actual column name (not `writes_enabled`). */
  databaseFlagColumn: "curated_writes_enabled",
  applicationPreventsDirectRpc: false,
  databasePreventsDirectRpc: true,
  /** List/import batch reads ignore the DB write kill switch (B1). */
  adminReadsRequireWriteKillSwitch: false,
  adminReadsRequireSuperAdmin: true,
} as const;
