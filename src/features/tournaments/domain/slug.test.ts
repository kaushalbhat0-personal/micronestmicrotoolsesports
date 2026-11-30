import { describe, expect, it } from "vitest";
import {
  slugifyTournamentTitle,
  tournamentPublicPathPreview,
  tournamentSlugCandidate,
} from "./slug";

describe("slugifyTournamentTitle", () => {
  it("normalizes the product examples", () => {
    expect(slugifyTournamentTitle("FRAGIX BGMI Championship 2026")).toBe(
      "fragix-bgmi-championship-2026",
    );
    expect(slugifyTournamentTitle("Pune Scrims: Season 2")).toBe("pune-scrims-season-2");
    expect(slugifyTournamentTitle("BGMI ₹1 Lakh Showdown")).toBe("bgmi-1-lakh-showdown");
  });

  it("handles spaces, punctuation and repeated separators", () => {
    expect(slugifyTournamentTitle("  City   Clash -- Cup!!  ")).toBe("city-clash-cup");
    expect(slugifyTournamentTitle("Hello___World")).toBe("hello-world");
  });

  it("handles empty and punctuation-only titles safely", () => {
    expect(slugifyTournamentTitle("")).toBe("tournament");
    expect(slugifyTournamentTitle("!!!")).toBe("tournament");
    expect(slugifyTournamentTitle("₹₹₹")).toBe("tournament");
  });

  it("strips diacritics consistently", () => {
    expect(slugifyTournamentTitle("Café Night Scrims")).toBe("cafe-night-scrims");
  });
});

describe("tournamentSlugCandidate", () => {
  it("returns the base on first attempt and suffixes deterministically", () => {
    expect(tournamentSlugCandidate("city-clash-cup", 1)).toBe("city-clash-cup");
    expect(tournamentSlugCandidate("city-clash-cup", 2)).toBe("city-clash-cup-2");
    expect(tournamentSlugCandidate("city-clash-cup", 3)).toBe("city-clash-cup-3");
  });

  it("keeps candidates within the max length when suffixing", () => {
    const long = "a".repeat(80);
    const candidate = tournamentSlugCandidate(long, 2);
    expect(candidate.length).toBeLessThanOrEqual(80);
    expect(candidate.endsWith("-2")).toBe(true);
  });
});

describe("tournamentPublicPathPreview", () => {
  it("builds a stable public path preview", () => {
    expect(tournamentPublicPathPreview("city-clash-cup")).toBe("/tournaments/city-clash-cup");
  });
});
