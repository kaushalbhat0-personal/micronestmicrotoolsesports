import { describe, expect, it } from "vitest";
import {
  accountSettingsLabel,
  primaryWorkspaceHref,
  showOrganiserWorkspace,
  showTeamWorkspace,
  type AccountCapabilities,
} from "./capabilities";

const base: AccountCapabilities = {
  hasPlayerProfile: false,
  hasOrganiserMembership: false,
  managedTeamCount: 0,
  managedOrganiserCount: 0,
};

describe("account identity capabilities", () => {
  it("hides Team workspace for organiser-only accounts", () => {
    const caps: AccountCapabilities = {
      ...base,
      hasOrganiserMembership: true,
      managedOrganiserCount: 1,
    };
    expect(showTeamWorkspace(caps)).toBe(false);
    expect(showOrganiserWorkspace(caps)).toBe(true);
    expect(primaryWorkspaceHref(caps)).toBe("/workspace/organizer");
    expect(accountSettingsLabel(caps)).toBe("Account");
  });

  it("shows Team workspace for player profiles without requiring organiser membership", () => {
    const caps: AccountCapabilities = {
      ...base,
      hasPlayerProfile: true,
    };
    expect(showTeamWorkspace(caps)).toBe(true);
    expect(primaryWorkspaceHref(caps)).toBe("/workspace/teams");
    expect(accountSettingsLabel(caps)).toBe("Profile settings");
  });

  it("keeps both workspaces for dual-purpose accounts", () => {
    const caps: AccountCapabilities = {
      hasPlayerProfile: true,
      hasOrganiserMembership: true,
      managedTeamCount: 1,
      managedOrganiserCount: 1,
    };
    expect(showTeamWorkspace(caps)).toBe(true);
    expect(showOrganiserWorkspace(caps)).toBe(true);
    expect(primaryWorkspaceHref(caps)).toBe("/workspace/teams");
  });

  it("shows Team workspace when managed teams exist even without a player profile row", () => {
    const caps: AccountCapabilities = {
      ...base,
      managedTeamCount: 2,
    };
    expect(showTeamWorkspace(caps)).toBe(true);
  });

  it("keeps Team workspace for blank accounts and does not force organiser onboarding", () => {
    expect(showTeamWorkspace(base)).toBe(true);
    expect(primaryWorkspaceHref(base)).toBe("/workspace/teams");
  });
});
