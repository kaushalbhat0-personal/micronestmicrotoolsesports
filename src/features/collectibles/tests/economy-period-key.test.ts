import { describe, expect, it } from "vitest";
import {
  fragixPeriodKeyFromUtc,
  isCollectiblesRewardSlug,
} from "../domain/economy";
import { claimCollectiblesRewardInputSchema } from "../schemas/economy";

describe("P30.7 FRAGIX period key (Asia/Kolkata)", () => {
  it("uses Kolkata calendar date near UTC midnight boundary", () => {
    // 2026-12-15 19:30 UTC == 2026-12-16 01:00 IST
    const instant = new Date("2026-12-15T19:30:00.000Z");
    expect(fragixPeriodKeyFromUtc(instant)).toBe("2026-12-16");
  });

  it("stays on previous Kolkata day before IST midnight", () => {
    // 2026-12-15 18:00 UTC == 2026-12-15 23:30 IST
    const instant = new Date("2026-12-15T18:00:00.000Z");
    expect(fragixPeriodKeyFromUtc(instant)).toBe("2026-12-15");
  });

  it("does not accept client-forged reward amounts via claim schema", () => {
    const parsed = claimCollectiblesRewardInputSchema.safeParse({
      ruleSlug: "daily_login",
      idempotencyKey: "test-key-abcdefgh",
      amount: 99999,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).not.toHaveProperty("amount");
    }
  });

  it("rejects unknown reward slugs including tournament placeholders", () => {
    expect(isCollectiblesRewardSlug("tournament_participation")).toBe(false);
    expect(isCollectiblesRewardSlug("daily_login")).toBe(true);
    const bad = claimCollectiblesRewardInputSchema.safeParse({
      ruleSlug: "scrim_participation",
      idempotencyKey: "test-key-abcdefgh",
    });
    expect(bad.success).toBe(false);
  });
});
