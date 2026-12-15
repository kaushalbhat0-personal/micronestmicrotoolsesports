import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminErrorState,
  AdminForbidden,
  AdminSignInPrompt,
} from "@/components/admin/admin-states";
import { CardDetailPanel } from "@/features/collectibles/components/card-detail-panel";
import { CollectibleCard } from "@/features/collectibles/components/collectible-card";
import {
  listHistoricalAdminRows,
  toAdminPreviewCard,
} from "@/features/collectibles/server/card-query";
import { gateAdminPage } from "../../../_lib/gate";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = {
  title: "Collectible card preview",
  robots: { index: false, follow: false },
};

export default async function AdminCollectibleDetailPreviewPage({
  params,
}: Props) {
  const { slug } = await params;
  const gate = await gateAdminPage();
  const description = "Admin-only draft card detail. Not published.";

  if (gate.status === "unauthenticated") {
    return (
      <AdminShell title="Card preview" description={description}>
        <AdminSignInPrompt />
      </AdminShell>
    );
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell title="Card preview" description={description}>
        <AdminForbidden />
      </AdminShell>
    );
  }

  let card;
  try {
    const rows = await listHistoricalAdminRows(gate.client);
    const row = rows.find((r) => r.slug === slug);
    if (!row) notFound();
    card = toAdminPreviewCard(row);
  } catch {
    return (
      <AdminShell title="Card preview" description={description}>
        <AdminErrorState message="Could not load card." />
      </AdminShell>
    );
  }

  return (
    <AdminShell title={card.ign} description={description}>
      <p className="mb-6 text-sm text-slate-400">
        <Link
          href={"/workspace/admin/collectibles/preview" as Route}
          className="underline"
        >
          All previews
        </Link>
      </p>
      <div className="flex justify-center">
        <CollectibleCard card={card} size="lg" expandHighlights />
      </div>
      <CardDetailPanel card={card} />
    </AdminShell>
  );
}
