/**
 * Pure model of R1 consent timestamp semantics (mirrors SQL upsert rules).
 * Used for unit tests without a live database.
 */

export type ConsentRow = {
  participates: boolean;
  consentedAt: string | null;
  withdrawnAt: string | null;
};

export type ConsentTransition = {
  nextParticipates: boolean;
  /** ISO timestamp representing "now" for the transition. */
  nowIso: string;
};

export function applyConsentTransition(
  current: ConsentRow | null,
  transition: ConsentTransition,
): ConsentRow {
  const { nextParticipates, nowIso } = transition;

  if (current === null) {
    return {
      participates: nextParticipates,
      consentedAt: nextParticipates ? nowIso : null,
      withdrawnAt: nextParticipates ? null : nowIso,
    };
  }

  if (nextParticipates) {
    const refreshing =
      current.participates !== true || current.withdrawnAt !== null;
    return {
      participates: true,
      consentedAt: refreshing ? nowIso : current.consentedAt,
      withdrawnAt: null,
    };
  }

  const transitioningOff = current.participates !== false;
  return {
    participates: false,
    consentedAt: current.consentedAt,
    withdrawnAt: transitioningOff
      ? nowIso
      : (current.withdrawnAt ?? nowIso),
  };
}
