import { describe, expect, it } from "vitest";
import {
  DEFAULT_DISPLAY_TIMEZONE,
  DEFAULT_TIMEZONE_LABEL,
  DEVELOPER_WORDING_MIGRATION,
  eventStatusLabel,
  formatEntryFeeInr,
  formatInrFromMinor,
  formatPrizePoolInr,
  formatTournamentDateTimeLine,
  gameKeyLabel,
  isoInstantToWallParts,
  minorToRupeeInput,
  moderationDecisionLabel,
  parseRupeesToMinor,
  participationFormatLabel,
  regionCodeLabel,
  timezoneDisplayLabel,
  tournamentStatusLabel,
  wallTimeToIsoInstant,
} from "./presentation";

describe("tournament status presentation", () => {
  it("maps lifecycle enums to human labels without exposing raw keys as copy", () => {
    expect(tournamentStatusLabel("draft")).toBe("Draft");
    expect(tournamentStatusLabel("submitted")).toBe("Pending review");
    expect(tournamentStatusLabel("published")).toBe("Published");
    expect(tournamentStatusLabel("unpublished")).toBe("Withdrawn");
    expect(tournamentStatusLabel("archived")).toBe("Archived");
  });

  it("maps event and format labels", () => {
    expect(eventStatusLabel("ongoing")).toBe("Live now");
    expect(participationFormatLabel("both")).toBe("Team or individual");
  });

  it("maps moderation decisions", () => {
    expect(moderationDecisionLabel("publish")).toBe("Approve and publish");
    expect(moderationDecisionLabel("return_to_draft")).toBe("Return for changes");
    expect(moderationDecisionLabel("republish")).toBe("Publish again");
    expect(moderationDecisionLabel("unpublish")).toBe("Unpublish listing");
  });
});

describe("INR currency presentation", () => {
  it("formats Indian grouping with rupee sign", () => {
    expect(formatInrFromMinor(50000)).toBe("₹500");
    expect(formatInrFromMinor(10_000_000)).toBe("₹1,00,000");
    expect(formatInrFromMinor(125_000_000)).toBe("₹12,50,000");
    expect(formatInrFromMinor(49950)).toBe("₹499.50");
  });

  it("preserves null vs zero semantics for fees and prizes", () => {
    expect(formatEntryFeeInr(null)).toBe("Not disclosed");
    expect(formatEntryFeeInr({ amountMinor: 0, currency: "INR" })).toBe("Free entry");
    expect(formatEntryFeeInr({ amountMinor: 50000, currency: "INR" })).toBe("₹500");
    expect(formatPrizePoolInr(null)).toBe("Not disclosed");
    expect(formatPrizePoolInr({ amountMinor: 0, currency: "INR" })).toBe("₹0");
  });

  it("parses rupee input to minor units without float drift", () => {
    expect(parseRupeesToMinor("500")).toEqual({ ok: true, amountMinor: 50000 });
    expect(parseRupeesToMinor("1,00,000")).toEqual({ ok: true, amountMinor: 10_000_000 });
    expect(parseRupeesToMinor("₹12,50,000")).toEqual({ ok: true, amountMinor: 125_000_000 });
    expect(parseRupeesToMinor("499.50")).toEqual({ ok: true, amountMinor: 49950 });
    expect(parseRupeesToMinor("")).toEqual({ ok: true, amountMinor: null });
    expect(parseRupeesToMinor("0")).toEqual({ ok: true, amountMinor: 0 });
  });

  it("rejects invalid precision and junk", () => {
    expect(parseRupeesToMinor("1.234").ok).toBe(false);
    expect(parseRupeesToMinor("-10").ok).toBe(false);
    expect(parseRupeesToMinor("abc").ok).toBe(false);
  });

  it("round-trips minor units to rupee input strings", () => {
    expect(minorToRupeeInput(50000)).toBe("500");
    expect(minorToRupeeInput(49950)).toBe("499.50");
    expect(minorToRupeeInput(null)).toBe("");
  });
});

describe("date/time presentation", () => {
  it("defaults to Asia/Kolkata with a plain-language label", () => {
    expect(DEFAULT_DISPLAY_TIMEZONE).toBe("Asia/Kolkata");
    expect(DEFAULT_TIMEZONE_LABEL).toBe("India Standard Time");
    expect(timezoneDisplayLabel("Asia/Kolkata")).toBe("India Standard Time");
    expect(timezoneDisplayLabel("Asia/Calcutta")).toBe("India Standard Time");
  });

  it("formats a readable line with timezone label", () => {
    const line = formatTournamentDateTimeLine("2026-12-01T10:00:00.000Z", "Asia/Kolkata");
    expect(line).toContain("India Standard Time");
    expect(line).not.toMatch(/UTC ISO/i);
    expect(line).not.toMatch(/IANA/i);
  });

  it("converts IST wall clock to the correct UTC instant (not UTC wall clock)", () => {
    // 15:30 IST on 1 Dec 2026 = 10:00 UTC
    const iso = wallTimeToIsoInstant("2026-12-01", "15:30", "Asia/Kolkata");
    expect(iso).toBe("2026-12-01T10:00:00.000Z");
    // Must not treat 15:30 as UTC.
    expect(iso).not.toBe("2026-12-01T15:30:00.000Z");
  });

  it("round-trips stored instants into IST wall parts for edit forms", () => {
    const parts = isoInstantToWallParts("2026-12-01T10:00:00.000Z", "Asia/Kolkata");
    expect(parts).toEqual({ date: "2026-12-01", time: "15:30" });
    const back = wallTimeToIsoInstant(parts!.date, parts!.time, "Asia/Kolkata");
    expect(back).toBe("2026-12-01T10:00:00.000Z");
  });

  it("rejects invalid wall date/time without inventing an instant", () => {
    expect(wallTimeToIsoInstant("2026-13-01", "15:30", "Asia/Kolkata")).toBeNull();
    expect(wallTimeToIsoInstant("2026-12-01", "25:00", "Asia/Kolkata")).toBeNull();
    expect(wallTimeToIsoInstant("2026-12-01", "15:30", "Not/AZone")).toBeNull();
  });
});

describe("game and region labels", () => {
  it("uses catalogue short names and BGMI region vocabulary only", () => {
    expect(gameKeyLabel("bgmi")).toBe("BGMI");
    expect(regionCodeLabel("north-america")).toBe("North America");
    expect(regionCodeLabel("india")).toBe("India");
  });
});

describe("developer wording migration map", () => {
  it("covers known developer-facing form labels for later phases", () => {
    expect(DEVELOPER_WORDING_MIGRATION["Entry fee (minor units)"]).toBe("Entry fee (₹)");
    expect(DEVELOPER_WORDING_MIGRATION["Timezone (IANA)"]).toBe("Time zone");
    expect(DEVELOPER_WORDING_MIGRATION.lifecycle).toBe("Tournament status");
  });
});
