/**
 * TCG identity-card **application** write gate (P30.1-E2 / R4).
 *
 * This TypeScript constant is an early UX / server-action gate only.
 * It does **not** prevent a direct authenticated PostgREST call to the
 * DEFINER RPCs. The database-level kill switch is
 * `public.tcg_identity_runtime.writes_enabled`, enforced inside
 * `set_tcg_card_participation` and `mint_or_activate_standard_identity_card`.
 *
 * Flip DB gate via service-role / admin SQL — not via this constant alone.
 */
export const TCG_IDENTITY_WRITES_ENABLED: boolean = true;

/** Documented enforcement boundary for audits and UI copy. */
export const TCG_WRITE_ENFORCEMENT = {
  applicationFlag: "TCG_IDENTITY_WRITES_ENABLED",
  databaseFlagTable: "tcg_identity_runtime",
  databaseFlagColumn: "writes_enabled",
  applicationPreventsDirectRpc: false,
  databasePreventsDirectRpc: true,
} as const;
