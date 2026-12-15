import { z } from "zod";
import { COLLECTIBLES_REWARD_SLUGS } from "../domain/economy";

export const claimCollectiblesRewardInputSchema = z.object({
  ruleSlug: z.enum(COLLECTIBLES_REWARD_SLUGS),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Idempotency key too short.")
    .max(128, "Idempotency key too long."),
});

export type ClaimCollectiblesRewardInput = z.infer<
  typeof claimCollectiblesRewardInputSchema
>;

export const collectiblesClaimResultSchema = z.object({
  status: z.enum(["granted", "already_claimed"]),
  replay: z.boolean(),
  rule_slug: z.string(),
  rule_version: z.number().int().positive(),
  claim_id: z.string().uuid(),
  ledger_id: z.string().uuid(),
  amount: z.number().int().nonnegative(),
  balance_after: z.number().int().nonnegative(),
  period_key: z.string(),
  currency_code: z.string(),
});

export const collectiblesRewardStatusRowSchema = z.object({
  slug: z.string(),
  activity_type: z.string(),
  amount: z.number(),
  frequency: z.string(),
  version: z.number(),
  eligibility_key: z.string(),
  claim_status: z.enum([
    "available",
    "claimed",
    "not_eligible",
    "verification_pending",
  ]),
  claimed_period_key: z.string().nullable(),
  claimed_at: z.string().nullable(),
  claimed_amount: z.number().nullable(),
  claimed_rule_version: z.number().nullable(),
});

export const collectiblesLedgerRowSchema = z.object({
  id: z.string().uuid(),
  direction: z.enum(["credit", "debit"]),
  amount: z.number(),
  balance_after: z.number(),
  entry_type: z.string(),
  source_type: z.string(),
  created_at: z.string(),
});

export const collectiblesEconomySnapshotSchema = z.object({
  currency_code: z.literal("earned_points"),
  balance: z.number().int().nonnegative(),
  economy_writes_enabled: z.boolean(),
  fragix_timezone: z.literal("Asia/Kolkata"),
  period_key: z.string().min(10).max(10),
  rewards: z.array(collectiblesRewardStatusRowSchema),
  recent_ledger: z.array(collectiblesLedgerRowSchema),
});
