// Pure Growth & Operations helpers (P25). No I/O. Safe for unit tests.

export type GrowthWindow = "7" | "30" | "90" | "all";

export function parseGrowthWindow(raw: string | undefined | null): GrowthWindow {
  if (raw === "7" || raw === "30" || raw === "90" || raw === "all") {
    return raw;
  }
  return "30";
}

/** Inclusive start of the rolling window in ISO UTC. `all` → null (no lower bound). */
export function windowStartIso(
  window: GrowthWindow,
  now: Date = new Date(),
): string | null {
  if (window === "all") {
    return null;
  }
  const days = Number(window);
  const start = new Date(now.getTime());
  start.setUTCDate(start.getUTCDate() - days);
  return start.toISOString();
}

export function ratePercent(
  numerator: number | null | undefined,
  denominator: number | null | undefined,
): number | null {
  if (
    numerator === null ||
    numerator === undefined ||
    denominator === null ||
    denominator === undefined ||
    denominator <= 0 ||
    !Number.isFinite(numerator) ||
    !Number.isFinite(denominator)
  ) {
    return null;
  }
  return Math.round((numerator / denominator) * 1000) / 10;
}

export function conversionPercent(
  currentStage: number | null | undefined,
  previousStage: number | null | undefined,
): number | null {
  return ratePercent(currentStage, previousStage);
}

export function formatRate(rate: number | null): string {
  if (rate === null) {
    return "—";
  }
  return `${rate}%`;
}

export function ageDays(
  isoTimestamp: string | null | undefined,
  now: Date = new Date(),
): number | null {
  if (!isoTimestamp) {
    return null;
  }
  const t = Date.parse(isoTimestamp);
  if (!Number.isFinite(t)) {
    return null;
  }
  return Math.max(0, Math.floor((now.getTime() - t) / (24 * 60 * 60 * 1000)));
}

export function averageHours(
  pairs: ReadonlyArray<{ start: string | null; end: string | null }>,
): number | null {
  const hours: number[] = [];
  for (const pair of pairs) {
    if (!pair.start || !pair.end) {
      continue;
    }
    const a = Date.parse(pair.start);
    const b = Date.parse(pair.end);
    if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) {
      continue;
    }
    hours.push((b - a) / (60 * 60 * 1000));
  }
  if (hours.length === 0) {
    return null;
  }
  const sum = hours.reduce((acc, h) => acc + h, 0);
  return Math.round((sum / hours.length) * 10) / 10;
}

/**
 * Registry eligibility mirror of player_bgmi_ownership_registry_eligible
 * (approved case + BGMI game_user_id match). Inputs stay server-side.
 */
export function isRegistryOwnershipEligible(input: {
  approvedClaimedId: string | null | undefined;
  liveBgmiGameUserId: string | null | undefined;
}): boolean {
  const claim =
    typeof input.approvedClaimedId === "string" ? input.approvedClaimedId.trim() : "";
  const live =
    typeof input.liveBgmiGameUserId === "string" ? input.liveBgmiGameUserId.trim() : "";
  return claim.length > 0 && live.length > 0 && claim === live;
}
