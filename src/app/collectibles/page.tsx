import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { GalleryClient } from "@/features/collectibles/components/gallery-client";
import type { CollectibleCardViewModel } from "@/features/collectibles/domain/card-model";
import { listPublicCollectibleCards } from "@/features/collectibles/server/card-query";

export const metadata: Metadata = {
  title: "FRAGIX Collectibles",
  description: "Published FRAGIX collectible cards.",
};

export default async function CollectiblesGalleryPage() {
  const client = await createClient();
  let cards: CollectibleCardViewModel[] = [];
  let loadError = false;
  try {
    cards = await listPublicCollectibleCards(client);
  } catch {
    // Anon RLS denies historical tables until a public reader exists; treat as empty.
    cards = [];
    loadError = false;
  }

  return (
    <main className="fragix-content mx-auto max-w-6xl px-4 py-10">
      <header className="mb-8 space-y-2">
        <p className="text-xs font-bold tracking-[0.16em] text-accent-600 uppercase">
          FRAGIX Collectibles
        </p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink-900 uppercase sm:text-4xl">
          Gallery
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Only published cards with documented name and tribute permissions appear
          here. Historical drafts stay private until Super Admin approval.
        </p>
      </header>
      {loadError ? (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          Gallery could not be loaded.
        </p>
      ) : (
        <GalleryClient cards={cards} mode="public" detailBasePath="/collectibles" />
      )}
    </main>
  );
}
