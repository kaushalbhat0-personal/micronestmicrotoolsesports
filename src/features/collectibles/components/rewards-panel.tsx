"use client";

import { useActionState, useMemo } from "react";
import type { CollectiblesEconomySnapshot } from "../domain/economy";
import {
  BGMI_VERIFICATION_REWARD_NOTES,
  DAILY_LOGIN_REWARD_NOTES,
  PROFILE_COMPLETION_REWARD_NOTES,
} from "../domain/economy";
import {
  claimRewardAction,
  type ClaimRewardActionState,
} from "../server/economy-actions";

const STATUS_LABEL: Record<string, string> = {
  available: "Available",
  claimed: "Claimed",
  not_eligible: "Not eligible",
  verification_pending: "Verification pending",
};

function rewardHelp(slug: string): string {
  if (slug === "daily_login") return DAILY_LOGIN_REWARD_NOTES;
  if (slug === "profile_completion") return PROFILE_COMPLETION_REWARD_NOTES;
  if (slug === "bgmi_ownership_approved") return BGMI_VERIFICATION_REWARD_NOTES;
  return "";
}

function rewardTitle(slug: string): string {
  if (slug === "daily_login") return "Daily login";
  if (slug === "profile_completion") return "Profile completion";
  if (slug === "bgmi_ownership_approved") return "BGMI verification";
  return slug;
}

function ClaimButton({
  slug,
  disabled,
}: {
  slug: string;
  disabled: boolean;
}) {
  const initial: ClaimRewardActionState | null = null;
  const [state, formAction, pending] = useActionState(claimRewardAction, initial);
  const idempotencyKey = useMemo(() => {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
    return `claim-${slug}-${Date.now()}`;
  }, [slug]);

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-2">
      <input type="hidden" name="ruleSlug" value={slug} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <button
        type="submit"
        disabled={disabled || pending}
        className="inline-flex min-h-[44px] items-center justify-center bg-[#FF9933] px-4 text-sm font-bold tracking-wide text-[#0A0E14] uppercase disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Claiming…" : "Claim"}
      </button>
      {state?.ok === true ? (
        <p className="text-sm text-[#138808]" role="status">
          {state.status === "granted"
            ? `Granted +${state.amount}. Balance ${state.balanceAfter}.`
            : `Already claimed. Balance ${state.balanceAfter}.`}
        </p>
      ) : null}
      {state?.ok === false ? (
        <p className="text-sm text-red-700" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

export function RewardsPanel({
  snapshot,
}: {
  snapshot: CollectiblesEconomySnapshot;
}) {
  return (
    <div className="space-y-8">
      <section
        aria-labelledby="points-balance-heading"
        className="border border-[#B0AAA5]/40 bg-[#0A0E14] px-4 py-5 text-white sm:px-6"
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-[#B0AAA5] uppercase">
          FRAGIX Collectibles
        </p>
        <h1
          id="points-balance-heading"
          className="mt-2 font-display text-3xl font-extrabold tracking-tight uppercase"
        >
          Arena Points
        </h1>
        <p className="mt-3 text-4xl font-bold text-[#FF9933] tabular-nums">
          {snapshot.balance}
        </p>
        <p className="mt-2 text-sm text-[#EAE7E5]">
          Earned points only. FRAGIX day {snapshot.period_key} ({snapshot.fragix_timezone}).
        </p>
        {!snapshot.economy_writes_enabled ? (
          <p className="mt-3 text-sm text-[#B0AAA5]" role="status">
            Reward claims are currently disabled by the platform economy switch.
          </p>
        ) : null}
      </section>

      <section aria-labelledby="rewards-heading" className="space-y-4">
        <h2
          id="rewards-heading"
          className="text-sm font-bold tracking-wide text-[#0A0E14] uppercase"
        >
          Rewards
        </h2>
        <ul className="space-y-3">
          {snapshot.rewards.map((reward) => {
            const canClaim = reward.claim_status === "available";
            return (
              <li
                key={reward.slug}
                className="border border-[#B0AAA5]/50 bg-white px-4 py-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#0A0E14]">
                      {rewardTitle(reward.slug)}
                    </h3>
                    <p className="mt-1 text-sm text-[#0A0E14]/80">
                      +{reward.amount} earned points · {reward.frequency}
                    </p>
                  </div>
                  <span className="text-xs font-bold tracking-wide text-[#000080] uppercase">
                    {STATUS_LABEL[reward.claim_status] ?? reward.claim_status}
                  </span>
                </div>
                <p className="mt-2 text-sm text-[#0A0E14]/70">{rewardHelp(reward.slug)}</p>
                {canClaim ? (
                  <ClaimButton slug={reward.slug} disabled={false} />
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="ledger-heading" className="space-y-3">
        <h2
          id="ledger-heading"
          className="text-sm font-bold tracking-wide text-[#0A0E14] uppercase"
        >
          Recent activity
        </h2>
        {snapshot.recent_ledger.length === 0 ? (
          <p className="text-sm text-[#0A0E14]/70">No points activity yet.</p>
        ) : (
          <ul className="divide-y divide-[#B0AAA5]/40 border border-[#B0AAA5]/40">
            {snapshot.recent_ledger.map((row) => (
              <li
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-sm"
              >
                <span className="font-medium text-[#0A0E14]">
                  {row.source_type} · {row.entry_type}
                </span>
                <span className="tabular-nums text-[#0A0E14]">
                  {row.direction === "credit" ? "+" : "-"}
                  {row.amount}
                  <span className="ml-2 text-[#0A0E14]/60">
                    → {row.balance_after}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
