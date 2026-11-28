// Server header wrapper (P14-D10 / P24).
// Orchestration only: establish session via cookie client, pass booleans
// to the interactive shell. No PII (email, id) crosses into navigation.
// isSuperAdmin is derived from rpc is_super_admin — never a client flag.

import { createClient } from "@/lib/supabase/server";
import { SiteHeaderShell } from "./site-header-shell";

export async function SiteHeader() {
  let signedIn = false;
  let isSuperAdmin = false;
  try {
    const client = await createClient();
    const {
      data: { user },
    } = await client.auth.getUser();
    signedIn = user !== null;
    if (signedIn) {
      const { data } = await client.rpc("is_super_admin");
      isSuperAdmin = data === true;
    }
  } catch {
    signedIn = false;
    isSuperAdmin = false;
  }
  return <SiteHeaderShell signedIn={signedIn} isSuperAdmin={isSuperAdmin} />;
}
