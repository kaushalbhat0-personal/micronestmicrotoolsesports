import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { primaryWorkspaceHref } from "@/features/account-identity/domain/capabilities";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Workspace",
  description: "Open your FRAGIX portal.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Capability-aware portal entry (P0-5 / P28.2 / P28.5).
 * Player identity lands on player home. Organiser-only lands on organiser
 * workspace. Dual-purpose switching is not offered.
 * Super Admin destination is used only when no player or organiser identity exists.
 */
export default async function WorkspaceIndexPage() {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  if (user === null) {
    redirect("/login?next=/workspace" as Route);
  }

  const capabilities = await resolveAccountCapabilities(client);
  if (capabilities === null) {
    redirect("/login?next=/workspace" as Route);
  }

  const { data: adminFlag } = await client.rpc("is_super_admin");
  const isSuperAdmin = adminFlag === true;

  redirect(primaryWorkspaceHref(capabilities, { isSuperAdmin }));
}
