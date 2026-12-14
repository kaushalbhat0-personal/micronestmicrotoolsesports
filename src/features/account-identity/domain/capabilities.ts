// Account identity capabilities (P0-5 / P28.2 / P28.5).
// Pure helpers: derive navigation/messaging from server-confirmed facts.
// Signup intent is UX routing only — never treat it as a privilege.
// Player and organiser portals are separate. Dual-purpose switching is
// intentionally unsupported for the current product.

import type { Route } from "next";

export type AccountCapabilities = {
  readonly hasPlayerProfile: boolean;
  readonly hasOrganiserMembership: boolean;
  readonly managedTeamCount: number;
  readonly managedOrganiserCount: number;
};

export type WorkspaceRouteOptions = {
  readonly isSuperAdmin?: boolean | undefined;
};

export function showPlayerHome(capabilities: AccountCapabilities): boolean {
  return capabilities.hasPlayerProfile;
}

export function showTeamWorkspace(capabilities: AccountCapabilities): boolean {
  // Team workspace is a player/team surface. Organiser-only and blank
  // accounts do not see it; membership or a player profile is required.
  return capabilities.hasPlayerProfile || capabilities.managedTeamCount > 0;
}

export function showOrganiserWorkspace(capabilities: AccountCapabilities): boolean {
  // Organiser portal navigation is for organiser-only accounts.
  // Player identities stay in the player portal and do not receive
  // organiser dashboard shortcuts.
  return capabilities.hasOrganiserMembership && !capabilities.hasPlayerProfile;
}

export function canAccessOrganiserCreate(capabilities: AccountCapabilities): boolean {
  // Player-only accounts stay in the player portal. Blank accounts and
  // existing organiser members may open organiser creation. No switcher.
  if (capabilities.hasOrganiserMembership) {
    return true;
  }
  return !capabilities.hasPlayerProfile;
}

export function isDualPurpose(capabilities: AccountCapabilities): boolean {
  return (
    (capabilities.hasPlayerProfile || capabilities.managedTeamCount > 0) &&
    capabilities.hasOrganiserMembership
  );
}

export function isIncompleteOnboarding(capabilities: AccountCapabilities): boolean {
  return (
    !capabilities.hasPlayerProfile &&
    !capabilities.hasOrganiserMembership &&
    capabilities.managedTeamCount === 0
  );
}

export function primaryWorkspaceHref(
  capabilities: AccountCapabilities,
  options?: WorkspaceRouteOptions,
): Route {
  // Generic and player sign-in land in the player portal when a player
  // identity exists. Organiser sign-in uses /workspace/organizer directly.
  if (showPlayerHome(capabilities) || capabilities.managedTeamCount > 0) {
    return capabilities.hasPlayerProfile
      ? ("/workspace/player" as Route)
      : "/workspace/teams";
  }
  if (capabilities.hasOrganiserMembership) {
    return "/workspace/organizer";
  }
  if (options?.isSuperAdmin === true) {
    return "/workspace/admin";
  }
  return "/onboarding/profile";
}

export function accountSettingsLabel(capabilities: AccountCapabilities): string {
  if (!capabilities.hasPlayerProfile && capabilities.hasOrganiserMembership) {
    return "Account";
  }
  return "Profile settings";
}

export const PLAYER_LOGIN_NEXT_PATH = "/workspace/player" as Route;
export const ORGANISER_LOGIN_NEXT_PATH = "/workspace/organizer" as Route;
