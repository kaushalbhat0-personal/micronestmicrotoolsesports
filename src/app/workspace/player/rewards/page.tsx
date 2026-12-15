import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RewardsPanel } from "@/features/collectibles/components/rewards-panel";
import { getMyCollectiblesEconomySnapshot } from "@/features/collectibles/server/economy";
import { resolveAccountCapabilities } from "@/features/account-identity/server/resolve-capabilities";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Collectibles rewards",
  description: "Earn Arena Points through FRAGIX participation.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PlayerRewardsPage() {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  if (user === null) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="font-display text-2xl font-extrabold tracking-tight uppercase">
          Collectibles rewards
        </h1>
        <p className="mt-3 text-sm text-slate-600">Sign in to view Arena Points.</p>
        <p className="mt-4">
          <Link
            href={"/login?next=/workspace/player/rewards" as Route}
            className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase"
          >
            Log in
          </Link>
        </p>
      </div>
    );
  }

  const capabilities = await resolveAccountCapabilities(client);
  if (capabilities === null) {
    redirect("/login?next=/workspace/player/rewards" as Route);
  }

  let snapshot;
  let loadError: string | null = null;
  try {
    snapshot = await getMyCollectiblesEconomySnapshot(client);
  } catch {
    snapshot = null;
    loadError =
      "Rewards are not available yet. The points ledger may still be pending production apply.";
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <p className="mb-4">
        <Link
          href={"/workspace/player" as Route}
          className="text-sm font-semibold text-[#000080] underline-offset-2 hover:underline"
        >
          ← Player home
        </Link>
      </p>
      {loadError || snapshot === null ? (
        <div
          className="border border-[#B0AAA5]/50 bg-white px-4 py-6 text-sm text-[#0A0E14]"
          role="alert"
        >
          {loadError}
        </div>
      ) : (
        <RewardsPanel snapshot={snapshot} />
      )}
    </div>
  );
}
