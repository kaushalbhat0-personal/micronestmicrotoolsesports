import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminErrorState,
  AdminForbidden,
  AdminSignInPrompt,
} from "@/components/admin/admin-states";
import { COLLECTIBLES_WRITE_ENFORCEMENT } from "@/features/collectibles/server/flags";
import { loadBundledHistoricalDataset } from "@/features/collectibles/server/import";
import {
  listHistoricalAdminRows,
} from "@/features/collectibles/server/card-query";
import { gateAdminPage } from "../_lib/gate";
import {
  CommunitySubjectPanel,
  CreateHistoricalPanel,
  HistoricalImportPanel,
  HistoricalQueue,
  PermissionsPanel,
} from "./_components/curation-panels";

export const metadata: Metadata = {
  title: "Collectibles curation",
  robots: { index: false, follow: false },
};

export default async function AdminCollectiblesPage() {
  const gate = await gateAdminPage();
  const description =
    "Historical player drafts, likeness permissions, and private evidence. Admin previews are not public publication.";

  if (gate.status === "unauthenticated") {
    return (
      <AdminShell title="Collectibles" description={description}>
        <AdminSignInPrompt />
      </AdminShell>
    );
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell title="Collectibles" description={description}>
        <AdminForbidden />
      </AdminShell>
    );
  }

  let rows;
  try {
    rows = await listHistoricalAdminRows(gate.client);
  } catch {
    return (
      <AdminShell title="Collectibles" description={description}>
        <AdminErrorState message="Collectibles queue could not be loaded. Confirm the P30.2-B (+ B1) migrations are applied." />
      </AdminShell>
    );
  }

  const importMeta = loadBundledHistoricalDataset().report;

  return (
    <AdminShell title="Collectibles" description={description}>
      <p className="mb-6 text-xs text-slate-500">
        App flag {COLLECTIBLES_WRITE_ENFORCEMENT.applicationFlag} is separate from DB{" "}
        {COLLECTIBLES_WRITE_ENFORCEMENT.databaseFlagTable}.
        {COLLECTIBLES_WRITE_ENFORCEMENT.databaseFlagColumn}. Admin reads stay available when
        writes are disabled. No automatic publish, likeness approval, or trading.
      </p>
      <div className="space-y-8">
        <HistoricalImportPanel
          meta={{
            filename: importMeta.filename,
            sha256: importMeta.sha256,
            dataRowCount: importMeta.dataRowCount,
            validRowCount: importMeta.validRowCount,
            invalidRowCount: importMeta.invalidRowCount,
            duplicatePlayerIds: importMeta.duplicatePlayerIds,
            duplicateNormalizedIgns: importMeta.duplicateNormalizedIgns,
            rarityValues: importMeta.rarityValues,
            headersMatch: importMeta.headersMatch,
          }}
        />
        <section aria-labelledby="hp-queue-heading">
          <h2
            id="hp-queue-heading"
            className="font-display mb-3 text-lg font-extrabold tracking-tight uppercase"
          >
            Historical queue ({rows.length})
          </h2>
          <HistoricalQueue rows={rows} />
        </section>
        <CreateHistoricalPanel />
        <PermissionsPanel />
        <CommunitySubjectPanel />
      </div>
    </AdminShell>
  );
}
