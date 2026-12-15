/**
 * Application early gate for curated collectibles writes (P30.2-B / B1).
 * Does NOT block direct authenticated RPCs — DB `collectibles_runtime.curated_writes_enabled` does.
 *
 * Admin list/import *reads* use `collectibles_assert_curated_reader` (Super Admin only)
 * and remain available when the DB write kill switch is off.
 */
export const COLLECTIBLES_CURATED_WRITES_ENABLED: boolean = true;

/**
 * App-side honesty flag for P30.7 economy.
 * DB `economy_writes_enabled` is authoritative and fail-closed (default false).
 * Keep this true so UI can attempt claims once ops enable the DB switch;
 * the RPC still refuses while the kill switch is off.
 */
export const COLLECTIBLES_ECONOMY_WRITES_ENABLED: boolean = true;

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

export const COLLECTIBLES_ECONOMY_ENFORCEMENT = {
  applicationFlag: "COLLECTIBLES_ECONOMY_WRITES_ENABLED",
  databaseFlagTable: "collectibles_runtime",
  databaseFlagColumn: "economy_writes_enabled",
  applicationPreventsDirectRpc: false,
  databasePreventsDirectRpc: true,
  fragixTimezone: "Asia/Kolkata",
} as const;
