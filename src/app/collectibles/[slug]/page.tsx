import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CollectibleCard } from "@/features/collectibles/components/collectible-card";
import { CardDetailPanel } from "@/features/collectibles/components/card-detail-panel";
import type { CollectibleCardViewModel } from "@/features/collectibles/domain/card-model";
import { listPublicCollectibleCards } from "@/features/collectibles/server/card-query";
import "@/features/collectibles/styles/collectible-card.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return {
    title: `Collectible · ${slug}`,
    robots: { index: true, follow: true },
  };
}

export default async function CollectiblePublicDetailPage({ params }: Props) {
  const { slug } = await params;
  const client = await createClient();
  let cards: CollectibleCardViewModel[] = [];
  try {
    cards = await listPublicCollectibleCards(client);
  } catch {
    cards = [];
  }
  const card = cards.find((c) => c.slug === slug);
  if (!card) notFound();

  return (
    <main className="cx-public-shell">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p className="mb-6 text-sm text-silver-400">
          <Link href={"/collectibles" as Route} className="underline">
            Back to gallery
          </Link>
        </p>
        <div className="flex justify-center">
          <CollectibleCard card={card} size="lg" expandHighlights />
        </div>
        <CardDetailPanel card={card} />
      </div>
    </main>
  );
}
