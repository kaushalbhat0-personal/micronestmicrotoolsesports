import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminErrorState,
  AdminForbidden,
  AdminSignInPrompt,
} from "@/components/admin/admin-states";
import { GalleryClient } from "@/features/collectibles/components/gallery-client";
import {
  listHistoricalAdminRows,
  toAdminPreviewCard,
} from "@/features/collectibles/server/card-query";
import { gateAdminPage } from "../../_lib/gate";

export const metadata: Metadata = {
  title: "Collectibles admin preview",
  robots: { index: false, follow: false },
};

export default async function AdminCollectiblesPreviewPage() {
  const gate = await gateAdminPage();
  const description =
    "Super Admin draft preview of imported historical cards. Not a public gallery.";

  if (gate.status === "unauthenticated") {
    return (
      <AdminShell title="Collectibles preview" description={description}>
        <AdminSignInPrompt />
      </AdminShell>
    );
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell title="Collectibles preview" description={description}>
        <AdminForbidden />
      </AdminShell>
    );
  }

  let cards;
  try {
    const rows = await listHistoricalAdminRows(gate.client);
    cards = rows.map(toAdminPreviewCard);
  } catch {
    return (
      <AdminShell title="Collectibles preview" description={description}>
        <AdminErrorState message="Could not load historical cards for preview." />
      </AdminShell>
    );
  }

  return (
    <AdminShell title="Collectibles preview" description={description}>
      <p className="mb-4 text-sm text-slate-400">
        <Link href={"/workspace/admin/collectibles" as Route} className="underline">
          Back to curation
        </Link>
        {" · "}
        {cards.length} draft cards · placeholders only · no player photographs
      </p>
      <GalleryClient
        cards={cards}
        mode="admin"
        detailBasePath="/workspace/admin/collectibles/preview"
      />
    </AdminShell>
  );
}
