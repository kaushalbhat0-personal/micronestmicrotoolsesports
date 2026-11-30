import { describe, expect, it } from "vitest";
import { PUBLIC_ORG_BRAND_DISCOVERY_ENABLED, parseSignupIntent, signupNextForIntent } from "./launch";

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
