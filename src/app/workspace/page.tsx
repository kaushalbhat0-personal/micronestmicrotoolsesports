import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import { primaryWorkspaceHref } from "@/features/account-identity/domain/capabilities";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Workspace",
  description: "Open your FRAGIX workspace.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Capability-aware workspace entry (P0-5).
 * Routes signed-in users to the primary workspace that matches their
 * identities. Does not grant privileges — only redirects.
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

  redirect(primaryWorkspaceHref(capabilities));
}
