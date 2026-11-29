// Account identity capabilities (P0-5).
// Pure helpers: derive navigation/messaging from server-confirmed facts.
// Signup intent is UX routing only — never treat it as a privilege.

import type { Route } from "next";

export type AccountCapabilities = {
  readonly hasPlayerProfile: boolean;
  readonly hasOrganiserMembership: boolean;
  readonly managedTeamCount: number;
  readonly managedOrganiserCount: number;
};

export function showTeamWorkspace(capabilities: AccountCapabilities): boolean {
  // Hide only for organiser-only accounts. Blank and player accounts keep
  // Team Workspace; player-dependent actions still require a profile server-side.
  if (capabilities.hasPlayerProfile || capabilities.managedTeamCount > 0) {
    return true;
  }
  return !capabilities.hasOrganiserMembership;
}

export function showOrganiserWorkspace(capabilities: AccountCapabilities): boolean {
  // Always available when signed in: membership opens overview; empty state
  // offers create. Players may activate an organiser identity later.
  return true;
}

export function primaryWorkspaceHref(capabilities: AccountCapabilities): Route {
  const teams = showTeamWorkspace(capabilities);
  if (capabilities.hasOrganiserMembership && !teams) {
    return "/workspace/organizer";
  }
  if (teams) {
    return "/workspace/teams";
  }
  if (capabilities.hasOrganiserMembership) {
    return "/workspace/organizer";
  }
  // No identities yet: default to player onboarding (signup intent is UX-only
  // and not stored). Organiser activation remains available via nav.
  return "/onboarding/profile";
}

export function accountSettingsLabel(capabilities: AccountCapabilities): string {
  if (!capabilities.hasPlayerProfile && capabilities.hasOrganiserMembership) {
    return "Account";
  }
  return "Profile settings";
}
