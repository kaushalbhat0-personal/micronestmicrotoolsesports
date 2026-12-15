/** P30.7 / P30.7.1 collectibles economy domain contracts (earned_points only in client). */

export const COLLECTIBLES_EARNED_POINTS = "earned_points" as const;
export const COLLECTIBLES_PURCHASED_CREDITS = "purchased_credits" as const;

export const COLLECTIBLES_FRAGIX_TIMEZONE = "Asia/Kolkata" as const;

export const COLLECTIBLES_REWARD_SLUGS = [
  "daily_login",
  "profile_completion",
  "bgmi_ownership_approved",
] as const;

export type CollectiblesRewardSlug = (typeof COLLECTIBLES_REWARD_SLUGS)[number];

export const COLLECTIBLES_REWARD_CLAIM_STATUSES = [
  "available",
  "claimed",
  "not_eligible",
  "verification_pending",
] as const;

export type CollectiblesRewardClaimStatus =
  (typeof COLLECTIBLES_REWARD_CLAIM_STATUSES)[number];

export const PROFILE_COMPLETION_REQUIRED_FIELDS = [
  "handle",
  "display_name",
  "avatar_or_bio",
  "game_profile",
] as const;

/** Authoritative profile completion = SQL player_profile_is_complete. */
export const PROFILE_COMPLETION_REWARD_NOTES =
  "Requires non-empty handle, display name, avatar OR bio, and ≥1 game profile.";

export const BGMI_VERIFICATION_REWARD_NOTES =
  "Requires approved BGMI ownership case whose claimed ID still matches live game_user_id (player_bgmi_ownership_registry_eligible).";

export const DAILY_LOGIN_REWARD_NOTES =
  "One claim per FRAGIX calendar day (Asia/Kolkata). Eligibility is the authenticated session; client date is ignored.";

/**
 * Cap policy (P30.7.1 locked):
 * - One-time milestones with bypass_earn_caps=true do NOT count toward daily/weekly soft caps.
 * - Cap-contributing rewards freeze counts_toward_earn_cap on the ledger row at grant time.
 * - Later rule version changes must not rewrite historical cap accounting.
 */
export const EARN_CAP_POLICY = {
  oneTimeMilestonesBypassCaps: true,
  dailyLoginCountsTowardCaps: true,
  accountingSource:
    "original credits with counts_toward_earn_cap minus linked reversals (original period)",
  timezone: COLLECTIBLES_FRAGIX_TIMEZONE,
} as const;

export type CollectiblesRewardStatusRow = {
  slug: string;
  activity_type: string;
  amount: number;
  frequency: string;
  version: number;
  eligibility_key: string;
  claim_status: CollectiblesRewardClaimStatus;
  claimed_period_key: string | null;
  claimed_at: string | null;
  claimed_amount: number | null;
  claimed_rule_version: number | null;
};

export type CollectiblesLedgerRow = {
  id: string;
  direction: "credit" | "debit";
  amount: number;
  balance_after: number;
  entry_type: string;
  source_type: string;
  created_at: string;
};

export type CollectiblesEconomySnapshot = {
  currency_code: typeof COLLECTIBLES_EARNED_POINTS;
  balance: number;
  economy_writes_enabled: boolean;
  fragix_timezone: typeof COLLECTIBLES_FRAGIX_TIMEZONE;
  period_key: string;
  rewards: CollectiblesRewardStatusRow[];
  recent_ledger: CollectiblesLedgerRow[];
};

export type CollectiblesClaimResult = {
  status: "granted" | "already_claimed";
  replay: boolean;
  rule_slug: string;
  rule_version: number;
  claim_id: string;
  ledger_id: string;
  amount: number;
  balance_after: number;
  period_key: string;
  currency_code: string;
};

export function isCollectiblesRewardSlug(
  value: string,
): value is CollectiblesRewardSlug {
  return (COLLECTIBLES_REWARD_SLUGS as readonly string[]).includes(value);
}

export function rewardClaimOperationCode(slug: string): string {
  return `reward_claim:${slug}`;
}

/**
 * FRAGIX calendar day key in Asia/Kolkata (mirrors SQL collectibles_fragix_period_key).
 */
export function fragixPeriodKeyFromUtc(
  instant: Date,
  timeZone: string = COLLECTIBLES_FRAGIX_TIMEZONE,
): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;
  if (!year || !month || !day) {
    throw new Error("Unable to format FRAGIX period key.");
  }
  return `${year}-${month}-${day}`;
}

/** Mirrors SQL fingerprint payload assembly for documentation/tests (not used for auth). */
export function buildRewardClaimFingerprintParts(input: {
  userId: string;
  slug: string;
  version: number;
  amount: number;
  currencyCode: string;
  periodKey: string;
}): string[] {
  return [
    "reward_claim",
    input.userId,
    input.slug,
    String(input.version),
    String(input.amount),
    input.currencyCode,
    input.periodKey,
  ];
}
