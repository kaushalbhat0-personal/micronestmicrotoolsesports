"use server";

import { revalidatePath } from "next/cache";
import { isCollectiblesRewardSlug } from "../domain/economy";
import {
  CollectiblesEconomyDisabledError,
  CollectiblesRewardNotEligibleError,
  CollectiblesRewardUnavailableError,
  CollectiblesUnauthenticatedError,
  CollectiblesValidationError,
} from "../domain/errors";
import { createClient } from "@/lib/supabase/server";
import { claimCollectiblesReward } from "./economy";

export type ClaimRewardActionState =
  | {
      ok: true;
      status: "granted" | "already_claimed";
      balanceAfter: number;
      amount: number;
    }
  | { ok: false; error: string };

export async function claimRewardAction(
  _prev: ClaimRewardActionState | null,
  formData: FormData,
): Promise<ClaimRewardActionState> {
  const ruleSlugRaw = String(formData.get("ruleSlug") ?? "");
  const idempotencyKey = String(formData.get("idempotencyKey") ?? "");

  if (!isCollectiblesRewardSlug(ruleSlugRaw)) {
    return { ok: false, error: "Unknown reward." };
  }

  try {
    const client = await createClient();
    const result = await claimCollectiblesReward(client, {
      ruleSlug: ruleSlugRaw,
      idempotencyKey,
    });
    revalidatePath("/workspace/player/rewards");
    revalidatePath("/workspace/player");
    return {
      ok: true,
      status: result.status,
      balanceAfter: result.balance_after,
      amount: result.amount,
    };
  } catch (error) {
    if (error instanceof CollectiblesUnauthenticatedError) {
      return { ok: false, error: "Sign in required." };
    }
    if (error instanceof CollectiblesEconomyDisabledError) {
      return { ok: false, error: "Rewards are temporarily unavailable." };
    }
    if (error instanceof CollectiblesRewardNotEligibleError) {
      return { ok: false, error: "You are not eligible for this reward yet." };
    }
    if (error instanceof CollectiblesRewardUnavailableError) {
      return { ok: false, error: "This reward is unavailable." };
    }
    if (error instanceof CollectiblesValidationError) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: "Could not claim reward. Try again." };
  }
}
