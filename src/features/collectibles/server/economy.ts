import type { SupabaseClient } from "@supabase/supabase-js";
import {
  type CollectiblesClaimResult,
  type CollectiblesEconomySnapshot,
  type CollectiblesRewardClaimStatus,
} from "../domain/economy";
import {
  CollectiblesEconomyDisabledError,
  CollectiblesOperationError,
  CollectiblesRewardNotEligibleError,
  CollectiblesRewardUnavailableError,
  CollectiblesUnauthenticatedError,
  CollectiblesValidationError,
} from "../domain/errors";
import {
  claimCollectiblesRewardInputSchema,
  collectiblesClaimResultSchema,
  collectiblesEconomySnapshotSchema,
} from "../schemas/economy";
import { COLLECTIBLES_ECONOMY_WRITES_ENABLED } from "./flags";

function mapRpcError(message: string): Error {
  const lower = message.toLowerCase();
  if (lower.includes("not authenticated")) {
    return new CollectiblesUnauthenticatedError();
  }
  if (lower.includes("economy writes disabled")) {
    return new CollectiblesEconomyDisabledError();
  }
  if (lower.includes("account not provisioned") || lower.includes("account not active")) {
    return new CollectiblesValidationError("Account is not ready for rewards.");
  }
  if (lower.includes("idempotency key conflict")) {
    return new CollectiblesValidationError(
      "Idempotency key was reused with a different request.",
    );
  }
  if (lower.includes("not eligible")) {
    return new CollectiblesRewardNotEligibleError();
  }
  if (
    lower.includes("reward rule unavailable") ||
    lower.includes("not yet valid") ||
    lower.includes("expired")
  ) {
    return new CollectiblesRewardUnavailableError();
  }
  if (lower.includes("invalid idempotency") || lower.includes("invalid rule")) {
    return new CollectiblesValidationError(message);
  }
  return new CollectiblesOperationError(message);
}

function normalizeRewardStatus(
  value: string,
): CollectiblesRewardClaimStatus {
  if (
    value === "available" ||
    value === "claimed" ||
    value === "not_eligible" ||
    value === "verification_pending"
  ) {
    return value;
  }
  return "not_eligible";
}

export async function getMyCollectiblesEconomySnapshot(
  client: SupabaseClient,
): Promise<CollectiblesEconomySnapshot> {
  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError || !user) {
    throw new CollectiblesUnauthenticatedError();
  }

  const { data, error } = await client.rpc("get_my_collectibles_economy_snapshot");
  if (error) {
    throw mapRpcError(error.message);
  }

  const raw = typeof data === "object" && data !== null ? data : {};
  const parsed = collectiblesEconomySnapshotSchema.safeParse({
    ...raw,
    economy_writes_enabled: Boolean(
      (raw as { economy_writes_enabled?: unknown }).economy_writes_enabled,
    ),
    rewards: Array.isArray((raw as { rewards?: unknown }).rewards)
      ? (raw as { rewards: unknown[] }).rewards.map((row) => {
          const r = row as Record<string, unknown>;
          return {
            ...r,
            claim_status: normalizeRewardStatus(String(r.claim_status ?? "")),
            claimed_period_key: r.claimed_period_key ?? null,
            claimed_at: r.claimed_at ?? null,
            claimed_amount: r.claimed_amount ?? null,
            claimed_rule_version: r.claimed_rule_version ?? null,
          };
        })
      : [],
    recent_ledger: Array.isArray((raw as { recent_ledger?: unknown }).recent_ledger)
      ? (raw as { recent_ledger: unknown[] }).recent_ledger
      : [],
  });

  if (!parsed.success) {
    throw new CollectiblesOperationError("Invalid economy snapshot payload.");
  }

  return parsed.data;
}

export async function claimCollectiblesReward(
  client: SupabaseClient,
  input: { ruleSlug: string; idempotencyKey: string },
): Promise<CollectiblesClaimResult> {
  if (!COLLECTIBLES_ECONOMY_WRITES_ENABLED) {
    throw new CollectiblesEconomyDisabledError();
  }

  const {
    data: { user },
    error: authError,
  } = await client.auth.getUser();
  if (authError || !user) {
    throw new CollectiblesUnauthenticatedError();
  }

  const parsedInput = claimCollectiblesRewardInputSchema.safeParse(input);
  if (!parsedInput.success) {
    throw new CollectiblesValidationError(
      parsedInput.error.issues[0]?.message ?? "Invalid claim input.",
    );
  }

  const { data, error } = await client.rpc("claim_collectibles_reward", {
    p_rule_slug: parsedInput.data.ruleSlug,
    p_idempotency_key: parsedInput.data.idempotencyKey,
  });

  if (error) {
    throw mapRpcError(error.message);
  }

  const parsed = collectiblesClaimResultSchema.safeParse(data);
  if (!parsed.success) {
    throw new CollectiblesOperationError("Invalid claim result payload.");
  }

  return parsed.data;
}
