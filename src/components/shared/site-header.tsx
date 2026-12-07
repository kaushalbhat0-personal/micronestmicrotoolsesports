// Server header wrapper (P14-D10 / P24 / P0-5 / P28.2).
// Orchestration only: establish session via cookie client, resolve
// identity capabilities server-side, pass booleans to the interactive shell.
// No PII (email, id) crosses into navigation.
// isSuperAdmin is derived from rpc is_super_admin — never a client flag.

import type { Route } from "next";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import {
  accountSettingsLabel,
  primaryWorkspaceHref,
  showOrganiserWorkspace,
  showPlayerHome,
  showTeamWorkspace,
} from "@/features/account-identity/domain/capabilities";
import { createClient } from "@/lib/supabase/server";
import { SiteHeaderShell } from "./site-header-shell";

export async function SiteHeader() {
  let signedIn = false;
  let isSuperAdmin = false;
  let showPlayer = false;
  let showTeams = false;
  let showOrganiser = false;
  let workspaceHref: Route = "/onboarding/profile";
  let settingsLabel = "Profile settings";

  try {
    const client = await createClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    signedIn = user !== null;
    if (signedIn) {
      const { data } = await client.rpc("is_super_admin");
      isSuperAdmin = data === true;
      const capabilities = await resolveAccountCapabilities(client);
      if (capabilities !== null) {
        showPlayer = showPlayerHome(capabilities);
        showTeams = showTeamWorkspace(capabilities);
        showOrganiser = showOrganiserWorkspace(capabilities);
        workspaceHref = primaryWorkspaceHref(capabilities, { isSuperAdmin });
        settingsLabel = accountSettingsLabel(capabilities);
      }
    }
  } catch {
    signedIn = false;
    isSuperAdmin = false;
    showPlayer = false;
    showTeams = false;
    showOrganiser = false;
  }

  return (
    <SiteHeaderShell
      signedIn={signedIn}
      isSuperAdmin={isSuperAdmin}
      showPlayerHome={showPlayer}
      showTeamWorkspace={showTeams}
      showOrganiserWorkspace={showOrganiser}
      primaryWorkspaceHref={workspaceHref}
      accountSettingsLabel={settingsLabel}
    />
  );
}
