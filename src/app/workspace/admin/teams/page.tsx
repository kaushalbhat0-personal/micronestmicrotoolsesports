import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  AdminEmptyState,
  AdminErrorState,
  AdminForbidden,
  AdminSignInPrompt,
} from "@/components/admin/admin-states";
import { listAdminTeams } from "@/server/admin/platform-directory";
import { gateAdminPage } from "../_lib/gate";

export const metadata: Metadata = {
  title: "Teams",
};

export default async function AdminTeamsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const gate = await gateAdminPage();
  if (gate.status === "unauthenticated") {
    return (
      <AdminShell title="Teams" description="Read-only team registry overview.">
        <AdminSignInPrompt />
      </AdminShell>
    );
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell title="Teams" description="Read-only team registry overview.">
        <AdminForbidden />
      </AdminShell>
    );
  }

  let page;
  try {
    page = await listAdminTeams(gate.client, { page: params.page });
  } catch {
    return (
      <AdminShell title="Teams" description="Read-only team registry overview.">
        <AdminErrorState message="Teams could not be loaded." />
      </AdminShell>
    );
  }

  const totalPages = Math.max(1, Math.ceil(page.total / page.pageSize));
  const prevPage = page.page > 1 ? page.page - 1 : null;
  const nextPage = page.page < totalPages ? page.page + 1 : null;

  return (
    <AdminShell
      title="Teams"
      description="Operational team inventory. No roster private fields or ownership evidence."
    >
      {page.rows.length === 0 ? (
        <AdminEmptyState title="No teams" description="No teams have been created yet." />
      ) : (
        <div className="overflow-x-auto rounded-none border border-white/10">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-arena-900 text-[11px] tracking-[0.14em] text-slate-400 uppercase">
              <tr>
                <th scope="col" className="px-3 py-3 font-bold">
                  Team
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Game
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Region
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Status
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Created
                </th>
              </tr>
            </thead>
            <tbody>
              {page.rows.map((row) => (
                <tr key={row.slug} className="border-t border-white/10">
                  <td className="px-3 py-3">
                    <span className="block font-semibold text-white">{row.name}</span>
                    <span className="font-mono text-[11px] text-slate-500">{row.slug}</span>
                  </td>
                  <td className="px-3 py-3 text-slate-300">{row.gameKey}</td>
                  <td className="px-3 py-3 text-slate-300">{row.regionCode}</td>
                  <td className="px-3 py-3 text-slate-300">
                    {row.lifecycleStatus}
                    {row.isPublic ? "" : " · private"}
                    {row.recruiting ? " · recruiting" : ""}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-slate-400">
                    {new Date(row.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <nav
        aria-label="Teams pagination"
        className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm"
      >
        <p className="text-slate-400">
          Page {page.page} of {totalPages} · {page.total} teams
        </p>
        <div className="flex gap-2">
          {prevPage ? (
            <Link
              href={`/workspace/admin/teams?page=${prevPage}` as Route}
              className="inline-flex min-h-[44px] items-center border border-white/20 px-3 font-semibold text-white hover:bg-white/10"
            >
              Previous
            </Link>
          ) : null}
          {nextPage ? (
            <Link
              href={`/workspace/admin/teams?page=${nextPage}` as Route}
              className="inline-flex min-h-[44px] items-center border border-white/20 px-3 font-semibold text-white hover:bg-white/10"
            >
              Next
            </Link>
          ) : null}
        </div>
      </nav>
    </AdminShell>
  );
}
