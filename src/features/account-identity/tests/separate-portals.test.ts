import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ORGANISER_LOGIN_NEXT_PATH,
  PLAYER_LOGIN_NEXT_PATH,
  primaryWorkspaceHref,
  showOrganiserWorkspace,
} from "../domain/capabilities";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

describe("P28.5 separate portal experience", () => {
  it("defaults player and organiser sign-in to their own portals", () => {
    expect(PLAYER_LOGIN_NEXT_PATH).toBe("/workspace/player");
    expect(ORGANISER_LOGIN_NEXT_PATH).toBe("/workspace/organizer");
  });

  it("does not offer organiser workspace navigation to a player identity", () => {
    expect(
      showOrganiserWorkspace({
        hasPlayerProfile: true,
        hasOrganiserMembership: true,
        managedTeamCount: 0,
        managedOrganiserCount: 1,
      }),
    ).toBe(false);
  });

  it("keeps organiser-only landing on the organiser workspace", () => {
    expect(
      primaryWorkspaceHref({
        hasPlayerProfile: false,
        hasOrganiserMembership: true,
        managedTeamCount: 0,
        managedOrganiserCount: 1,
      }),
    ).toBe("/workspace/organizer");
  });

  it("keeps player home free of organiser dashboard shortcuts", () => {
    const playerHome = readFileSync(join(root, "app", "workspace", "player", "page.tsx"), "utf8");
    expect(playerHome).not.toContain('href={"/workspace/organizer"');
    expect(playerHome).not.toContain("Activate organiser");
    expect(playerHome).not.toContain("Open organiser workspace");
    expect(playerHome).toContain('redirect("/workspace/organizer"');
  });

  it("removes the dual-purpose workspace chooser", () => {
    const workspaceIndex = readFileSync(join(root, "app", "workspace", "page.tsx"), "utf8");
    expect(workspaceIndex).not.toContain("Choose a workspace");
    expect(workspaceIndex).not.toContain("isDualPurpose");
  });

  it("keeps player-only accounts out of organiser create UX", () => {
    const onboarding = readFileSync(join(root, "app", "onboarding", "organiser", "page.tsx"), "utf8");
    const workspace = readFileSync(join(root, "app", "workspace", "organizer", "page.tsx"), "utf8");
    expect(onboarding).toContain("canAccessOrganiserCreate");
    expect(workspace).toContain("WorkspacePlayerPortalOnly");
  });

  it("exposes a dedicated organiser sign-in route", () => {
    const organiserLogin = readFileSync(
      join(root, "app", "login", "organiser", "page.tsx"),
      "utf8",
    );
    expect(organiserLogin).toContain("ORGANISER_LOGIN_NEXT_PATH");
    expect(organiserLogin).toContain("Organiser sign in");
  });
});
