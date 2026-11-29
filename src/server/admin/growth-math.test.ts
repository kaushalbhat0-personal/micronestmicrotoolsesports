import { describe, expect, it } from "vitest";
import {
  ageDays,
  averageHours,
  conversionPercent,
  isRegistryOwnershipEligible,
  parseGrowthWindow,
  ratePercent,
  windowStartIso,
} from "./growth-math";

describe("P25 growth math", () => {
  it("parses growth windows and defaults invalid input to 30", () => {
    expect(parseGrowthWindow("7")).toBe("7");
    expect(parseGrowthWindow("90")).toBe("90");
    expect(parseGrowthWindow("all")).toBe("all");
    expect(parseGrowthWindow("nope")).toBe("30");
    expect(parseGrowthWindow(undefined)).toBe("30");
  });

  it("computes UTC window starts and treats all as unbounded", () => {
    const now = new Date("2026-11-29T12:00:00.000Z");
    expect(windowStartIso("all", now)).toBeNull();
    expect(windowStartIso("7", now)).toBe("2026-11-22T12:00:00.000Z");
    expect(windowStartIso("30", now)).toBe("2026-10-30T12:00:00.000Z");
  });

  it("handles zero denominators and nulls for rates", () => {
    expect(ratePercent(5, 10)).toBe(50);
    expect(ratePercent(1, 3)).toBe(33.3);
    expect(ratePercent(0, 0)).toBeNull();
    expect(ratePercent(null, 10)).toBeNull();
    expect(conversionPercent(4, 8)).toBe(50);
    expect(conversionPercent(4, 0)).toBeNull();
  });

  it("computes age and average review hours with null/invalid timestamps skipped", () => {
    const now = new Date("2026-11-29T00:00:00.000Z");
    expect(ageDays("2026-11-27T00:00:00.000Z", now)).toBe(2);
    expect(ageDays(null, now)).toBeNull();
    expect(ageDays("not-a-date", now)).toBeNull();
    expect(
      averageHours([
        { start: "2026-11-28T00:00:00.000Z", end: "2026-11-28T12:00:00.000Z" },
        { start: null, end: "2026-11-28T12:00:00.000Z" },
        { start: "2026-11-28T00:00:00.000Z", end: "2026-11-27T00:00:00.000Z" },
      ]),
    ).toBe(12);
    expect(averageHours([])).toBeNull();
  });

  it("mirrors C1A ownership eligibility without exposing IDs in API surface", () => {
    expect(
      isRegistryOwnershipEligible({
        approvedClaimedId: "5123456789",
        liveBgmiGameUserId: "5123456789",
      }),
    ).toBe(true);
    expect(
      isRegistryOwnershipEligible({
        approvedClaimedId: "5123456789",
        liveBgmiGameUserId: "999",
      }),
    ).toBe(false);
    expect(
      isRegistryOwnershipEligible({
        approvedClaimedId: null,
        liveBgmiGameUserId: "5123456789",
      }),
    ).toBe(false);
  });
});
