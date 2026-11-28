"use client";

import { useState } from "react";
import { ShareDownloadButton } from "@/components/shared/share-download-button";
import type { PublicTeamDetail } from "@/features/teams/domain/team-directory";
import {
  buildTeamShareSpec,
  toTeamShareInput,
} from "@/features/teams/share/team-card-model";

export function TeamShareCard({
  card,
  teamUrl,
}: {
  card: PublicTeamDetail;
  teamUrl: string;
}) {
  const input = toTeamShareInput(card, teamUrl);
  const spec = input === null ? null : buildTeamShareSpec(input);
  const [copyStatus, setCopyStatus] = useState<"idle" | "ok" | "err">("idle");

  async function copyTeamUrl(): Promise<void> {
    try {
      const absolute =
        typeof window !== "undefined"
          ? new URL(teamUrl, window.location.origin).toString()
          : teamUrl;
      await navigator.clipboard.writeText(absolute);
      setCopyStatus("ok");
    } catch {
      setCopyStatus("err");
    }
  }

  return (
    <section
      aria-labelledby="team-share-heading"
      className="rounded-[4px] border border-arena-line bg-arena-900 p-4 sm:p-6"
    >
      <h2
        id="team-share-heading"
        className="font-display text-lg font-bold tracking-tight text-paper uppercase"
      >
        Share card
      </h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed break-words text-slate-light">
        Download a FRAGIX PNG from public team fields only. Roster identities and open-role
        vacancies are never invented.
      </p>
      <p className="mt-2 max-w-full font-mono text-xs break-all text-accent-300">{teamUrl}</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] border border-arena-line bg-transparent px-4 py-2 text-sm font-semibold text-paper hover:bg-arena-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper sm:w-auto"
          onClick={() => {
            void copyTeamUrl();
          }}
        >
          Copy team link
        </button>
        <ShareDownloadButton
          spec={spec}
          label={
            card.recruiting
              ? "Download recruitment PNG"
              : "Download team profile PNG"
          }
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] bg-accent-600 px-4 py-2 text-sm font-semibold text-paper hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper disabled:opacity-50 sm:w-auto"
        />
        {copyStatus === "ok" ? (
          <p role="status" aria-live="polite" className="text-xs font-medium text-success">
            Link copied.
          </p>
        ) : null}
        {copyStatus === "err" ? (
          <p role="status" aria-live="polite" className="text-xs font-medium text-danger">
            Could not copy. Use the URL above.
          </p>
        ) : null}
      </div>
      {spec?.disclaimer ? (
        <p className="mt-4 text-[11px] leading-snug break-words text-slate-light">
          {spec.disclaimer}
        </p>
      ) : null}
    </section>
  );
}
