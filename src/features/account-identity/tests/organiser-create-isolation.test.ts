import { describe, expect, it } from "vitest";
import { canAccessOrganiserCreate } from "../domain/capabilities";

describe("P29.2 organiser create isolation", () => {
  it("denies player-only accounts", () => {
    expect(
      canAccessOrganiserCreate({
        hasPlayerProfile: true,
        hasOrganiserMembership: false,
        managedTeamCount: 0,
        managedOrganiserCount: 0,
      }),
    ).toBe(false);
  });

  it("allows blank organiser onboarding accounts", () => {
    expect(
      canAccessOrganiserCreate({
        hasPlayerProfile: false,
        hasOrganiserMembership: false,
        managedTeamCount: 0,
        managedOrganiserCount: 0,
      }),
    ).toBe(true);
  });

  it("allows existing organiser members, including accounts that also have a player profile", () => {
    expect(
      canAccessOrganiserCreate({
        hasPlayerProfile: true,
        hasOrganiserMembership: true,
        managedTeamCount: 0,
        managedOrganiserCount: 1,
      }),
    ).toBe(true);
  });
});
