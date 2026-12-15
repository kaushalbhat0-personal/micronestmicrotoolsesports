/**
 * Pure helpers mirroring P30.7.3 collectibles_earn_cap_consumed policy.
 * Attribution uses the ORIGINAL credit's period; reversals restore capacity
 * in that same period (not the reversal timestamp).
 */

export type CapCredit = {
  id: string;
  amount: number;
  createdAtMs: number;
  countsTowardEarnCap: boolean;
  entryType: "reward" | "admin_adjust" | "reversal" | string;
  direction: "credit" | "debit";
};

export type CapReversal = {
  reversesLedgerId: string;
  amount: number;
  entryType: "reversal" | string;
};

export function earnCapConsumedInPeriod(input: {
  credits: CapCredit[];
  reversals: CapReversal[];
  periodStartMs: number;
  periodEndMs: number;
}): number {
  let total = 0;
  for (const credit of input.credits) {
    if (
      credit.entryType !== "reward" ||
      credit.direction !== "credit" ||
      !credit.countsTowardEarnCap
    ) {
      continue;
    }
    if (
      credit.createdAtMs < input.periodStartMs ||
      credit.createdAtMs >= input.periodEndMs
    ) {
      continue;
    }
    const reversed = input.reversals
      .filter(
        (r) =>
          r.entryType === "reversal" && r.reversesLedgerId === credit.id,
      )
      .reduce((sum, r) => sum + r.amount, 0);
    total += Math.max(0, credit.amount - reversed);
  }
  return total;
}
