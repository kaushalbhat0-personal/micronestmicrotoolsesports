import { describe, expect, it } from "vitest";
import {
  accountSettingsLabel,
  isDualPurpose,
  isIncompleteOnboarding,
  primaryWorkspaceHref,
  showOrganiserWorkspace,
  showPlayerHome,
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
  it("hides Team workspace and lands organiser-only accounts on organiser workspace", () => {
    const caps: AccountCapabilities = {
      ...base,
      hasOrganiserMembership: true,
      managedOrganiserCount: 1,
    };
    expect(showTeamWorkspace(caps)).toBe(false);
    expect(showOrganiserWorkspace(caps)).toBe(true);
    expect(showPlayerHome(caps)).toBe(false);
    expect(primaryWorkspaceHref(caps)).toBe("/workspace/organizer");
    expect(accountSettingsLabel(caps)).toBe("Account");
  });

  it("sends player-only accounts to player home and hides organiser workspace nav", () => {
    const caps: AccountCapabilities = {
      ...base,
      hasPlayerProfile: true,
    };
    expect(showTeamWorkspace(caps)).toBe(true);
    expect(showOrganiserWorkspace(caps)).toBe(false);
    expect(showPlayerHome(caps)).toBe(true);
    expect(primaryWorkspaceHref(caps)).toBe("/workspace/player");
    expect(accountSettingsLabel(caps)).toBe("Profile settings");
  });

  it("treats dual-purpose as unsupported and keeps player portal routing", () => {
    const caps: AccountCapabilities = {
      hasPlayerProfile: true,
      hasOrganiserMembership: true,
      managedTeamCount: 1,
      managedOrganiserCount: 1,
    };
    expect(showTeamWorkspace(caps)).toBe(true);
    expect(showOrganiserWorkspace(caps)).toBe(false);
    expect(isDualPurpose(caps)).toBe(true);
    expect(primaryWorkspaceHref(caps)).toBe("/workspace/player");
  });

  it("shows Team workspace when managed teams exist even without a player profile row", () => {
    const caps: AccountCapabilities = {
      ...base,
      managedTeamCount: 2,
    };
    expect(showTeamWorkspace(caps)).toBe(true);
    expect(primaryWorkspaceHref(caps)).toBe("/workspace/teams");
  });

  it("sends blank accounts to profile onboarding instead of a workspace", () => {
    expect(showTeamWorkspace(base)).toBe(false);
    expect(showOrganiserWorkspace(base)).toBe(false);
    expect(isIncompleteOnboarding(base)).toBe(true);
    expect(primaryWorkspaceHref(base)).toBe("/onboarding/profile");
  });

  it("sends Super Admin accounts with no player or organiser identity to Control Center", () => {
    expect(primaryWorkspaceHref(base, { isSuperAdmin: true })).toBe("/workspace/admin");
  });
});
