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
import { listAdminAuditLogs } from "@/server/admin/audit-log-reader";
import { gateAdminPage } from "../_lib/gate";

export const metadata: Metadata = {
  title: "Activity logs",
};

export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; action?: string }>;
}) {
  const params = await searchParams;
  const gate = await gateAdminPage();

  if (gate.status === "unauthenticated") {
    return (
      <AdminShell title="Activity logs" description="Append-only administrative audit trail.">
        <AdminSignInPrompt />
      </AdminShell>
    );
  }
  if (gate.status === "forbidden") {
    return (
      <AdminShell title="Activity logs" description="Append-only administrative audit trail.">
        <AdminForbidden />
      </AdminShell>
    );
  }

  let page;
  try {
    page = await listAdminAuditLogs(gate.client, {
      page: params.page,
      action: params.action,
    });
  } catch {
    return (
      <AdminShell title="Activity logs" description="Append-only administrative audit trail.">
        <AdminErrorState message="Activity logs could not be loaded." />
      </AdminShell>
    );
  }

  const totalPages = Math.max(1, Math.ceil(page.total / page.pageSize));
  const prevPage = page.page > 1 ? page.page - 1 : null;
  const nextPage = page.page < totalPages ? page.page + 1 : null;

  return (
    <AdminShell
      title="Activity logs"
      description="Immutable admin actions. Secrets, evidence paths and private Player IDs are never shown."
    >
      <form method="get" className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="block min-w-0 flex-1 text-sm">
          <span className="mb-1 block text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase">
            Filter by action
          </span>
          <input
            name="action"
            defaultValue={params.action ?? ""}
            placeholder="e.g. bgmi_ownership.approve"
            className="min-h-[44px] w-full rounded-none border border-white/15 bg-arena-900 px-3 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          />
        </label>
        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center justify-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Apply
        </button>
      </form>

      {page.entries.length === 0 ? (
        <AdminEmptyState
          title="No activity yet"
          description="Administrative decisions will appear here as they are recorded."
        />
      ) : (
        <div className="overflow-x-auto rounded-none border border-white/10">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-arena-900 text-[11px] tracking-[0.14em] text-slate-400 uppercase">
              <tr>
                <th scope="col" className="px-3 py-3 font-bold">
                  When
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Action
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Target
                </th>
                <th scope="col" className="px-3 py-3 font-bold">
                  Outcome
                </th>
              </tr>
            </thead>
            <tbody>
              {page.entries.map((entry) => (
                <tr key={entry.id} className="border-t border-white/10 align-top">
                  <td className="px-3 py-3 whitespace-nowrap text-slate-300">
                    {new Date(entry.createdAt).toLocaleString()}
                  </td>
                  <td className="px-3 py-3 font-mono text-xs text-white">{entry.action}</td>
                  <td className="px-3 py-3 text-slate-300">
                    <span className="block">{entry.targetType}</span>
                    {entry.targetId ? (
                      <span className="mt-0.5 block font-mono text-[11px] break-all text-slate-500">
                        {entry.targetId}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 text-slate-300">
                    {entry.reason ? <p className="text-xs">{entry.reason}</p> : null}
                    {entry.afterEntries.length > 0 ? (
                      <dl className="mt-1 space-y-0.5 text-[11px] text-slate-400">
                        {entry.afterEntries.map((e) => (
                          <div key={e.key} className="flex gap-2">
                            <dt className="shrink-0 font-semibold">{e.key}</dt>
                            <dd className="min-w-0 break-all">{e.text}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <nav
        aria-label="Activity pagination"
        className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm"
      >
        <p className="text-slate-400">
          Page {page.page} of {totalPages} · {page.total} events
        </p>
        <div className="flex gap-2">
          {prevPage ? (
            <Link
              href={
                (`/workspace/admin/activity?page=${prevPage}${
                  params.action ? `&action=${encodeURIComponent(params.action)}` : ""
                }` as Route)
              }
              className="inline-flex min-h-[44px] items-center border border-white/20 px-3 font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Previous
            </Link>
          ) : null}
          {nextPage ? (
            <Link
              href={
                (`/workspace/admin/activity?page=${nextPage}${
                  params.action ? `&action=${encodeURIComponent(params.action)}` : ""
                }` as Route)
              }
              className="inline-flex min-h-[44px] items-center border border-white/20 px-3 font-semibold text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Next
            </Link>
          ) : null}
        </div>
      </nav>
    </AdminShell>
  );
}
