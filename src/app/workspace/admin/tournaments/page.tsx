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
import { listAdminTournaments } from "@/server/admin/platform-directory";
import { gateAdminPage } from "../_lib/gate";

export const metadata: Metadata = {
  title: "Tournaments",
};

export default async function AdminTournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const gate = await gateAdminPage();
  if (gate.status === "unauthenticated") {
    return (
      <AdminShell title="Tournaments" description="Read-only tournament listings overview.">
        <AdminSignInPrompt />
      </AdminShell>
    );
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell title="Tournaments" description="Read-only tournament listings overview.">
        <AdminForbidden />
      </AdminShell>
    );
  }

  let page;
  try {
    page = await listAdminTournaments(gate.client, { page: params.page });
  } catch {
    return (
      <AdminShell title="Tournaments" description="Read-only tournament listings overview.">
        <AdminErrorState message="Tournaments could not be loaded." />
      </AdminShell>
    );
  }

  const totalPages = Math.max(1, Math.ceil(page.total / page.pageSize));
  const prevPage = page.page > 1 ? page.page - 1 : null;
  const nextPage = page.page < totalPages ? page.page + 1 : null;

  return (
    <AdminShell
      title="Tournaments"
      description="Operational listing inventory across lifecycle states. Publish/return moderation remains disabled."
    >
      {page.rows.length === 0 ? (
        <AdminEmptyState
          title="No tournaments"
          description="No tournament listings have been created yet."
        />
      ) : (
        <div className="overflow-x-auto rounded-none border border-white/10">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-arena-900 text-[11px] tracking-[0.14em] text-slate-400 uppercase">
              <tr>
                <th scope="col" className="px-3 py-3 font-bold">
                  Tournament
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Game
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Organiser
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Lifecycle
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Starts
                </th>
              </tr>
            </thead>
            <tbody>
              {page.rows.map((row) => (
                <tr key={row.slug} className="border-t border-white/10">
                  <td className="px-3 py-3">
                    <span className="block font-semibold text-white">{row.title}</span>
                    <span className="font-mono text-[11px] text-slate-500">{row.slug}</span>
                  </td>
                  <td className="px-3 py-3 text-slate-300">
                    {row.gameKey}
                    <span className="mt-0.5 block text-[11px] text-slate-500">{row.regionCode}</span>
                  </td>
                  <td className="px-3 py-3 text-slate-300">{row.organizerName}</td>
                  <td className="px-3 py-3 text-slate-300">{row.lifecycle}</td>
                  <td className="px-3 py-3 whitespace-nowrap text-slate-400">
                    {new Date(row.startsAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <nav
        aria-label="Tournaments pagination"
        className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm"
      >
        <p className="text-slate-400">
          Page {page.page} of {totalPages} · {page.total} listings
        </p>
        <div className="flex gap-2">
          {prevPage ? (
            <Link
              href={`/workspace/admin/tournaments?page=${prevPage}` as Route}
              className="inline-flex min-h-[44px] items-center border border-white/20 px-3 font-semibold text-white hover:bg-white/10"
            >
              Previous
            </Link>
          ) : null}
          {nextPage ? (
            <Link
              href={`/workspace/admin/tournaments?page=${nextPage}` as Route}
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
