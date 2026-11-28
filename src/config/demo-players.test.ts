import { describe, expect, it } from "vitest";
import {
  DEMO_SHOWCASE_PLAYERS,
  SHOWCASE_FORBIDDEN_FIELDS,
  SHOWCASE_PUBLIC_FIELDS,
  wrapShowcaseIndex,
} from "./demo-players";
import { PUBLIC_ORG_BRAND_DISCOVERY_ENABLED, parseSignupIntent, signupNextForIntent } from "./launch";

describe("demo showcase boundary (P22 / P22.1)", () => {
  it("maps four local demo portraits with illustrative DEMO labels", () => {
    expect(DEMO_SHOWCASE_PLAYERS).toHaveLength(4);
    expect(DEMO_SHOWCASE_PLAYERS.map((p) => p.handle)).toEqual([
      "DEMO_IGL",
      "DEMO_ASSAULTER",
      "DEMO_SNIPER",
      "DEMO_SUPPORT",
    ]);
    expect(DEMO_SHOWCASE_PLAYERS.map((p) => p.roleLabel)).toEqual([
      "In-Game Leader",
      "Entry Fragger",
      "Long-Range Specialist",
      "Team Support",
    ]);
    for (const player of DEMO_SHOWCASE_PLAYERS) {
      expect(player.imageSrc.startsWith("/assets/demo-players/")).toBe(true);
      expect(player.imageSrc.endsWith(".webp")).toBe(true);
      expect(player.statusLabel).toBe("DEMO");
      expect(player.imageAlt.toLowerCase()).toContain("illustrative");
      expect(player.imageAlt.toLowerCase()).toContain("not a real fragix player");
    }
  });

  it("loops carousel indices for next/previous navigation", () => {
    expect(wrapShowcaseIndex(3, 1, 4)).toBe(0);
    expect(wrapShowcaseIndex(0, -1, 4)).toBe(3);
  });

  it("forbids private verification fields on the future live-player contract", () => {
    expect(SHOWCASE_PUBLIC_FIELDS).toContain("handle");
    expect(SHOWCASE_FORBIDDEN_FIELDS).toEqual(
      expect.arrayContaining(["game_user_id", "evidence", "reviewer", "ownership_case"]),
    );
    for (const forbidden of SHOWCASE_FORBIDDEN_FIELDS) {
      expect(SHOWCASE_PUBLIC_FIELDS as readonly string[]).not.toContain(forbidden);
    }
  });
});

describe("launch visibility + signup intent (P22)", () => {
  it("keeps organization/brand public discovery disabled by default", () => {
    expect(PUBLIC_ORG_BRAND_DISCOVERY_ENABLED).toBe(false);
  });

  it("routes player and organiser intents without treating them as privileges", () => {
    expect(parseSignupIntent("player")).toBe("player");
    expect(parseSignupIntent("organiser")).toBe("organiser");
    expect(parseSignupIntent("admin")).toBeNull();
    expect(signupNextForIntent("player")).toBe("/onboarding/profile");
    expect(signupNextForIntent("organiser")).toBe("/onboarding/organiser");
  });
});
