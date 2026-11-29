"use client";

import { useState } from "react";
import { ShareDownloadButton } from "@/components/shared/share-download-button";
import type { PublicPlayerCard } from "@/features/player-profile/domain/directory";
import {
  buildPlayerShareSpec,
  toPlayerShareInput,
} from "@/features/player-profile/share/player-card-model";
import { trackProductEvent } from "@/features/product-analytics/client/track";

export function PlayerShareCard({
  card,
  profileUrl,
  ownershipReviewed = false,
}: {
  card: PublicPlayerCard;
  profileUrl: string;
  /** From separate public ownership reader — never invent or client-supply. */
  ownershipReviewed?: boolean | undefined;
}) {
  const input = toPlayerShareInput(card, profileUrl);
  const spec =
    input === null ? null : buildPlayerShareSpec(input, { ownershipReviewed });
  const [copyStatus, setCopyStatus] = useState<"idle" | "ok" | "err">("idle");

  async function copyProfileUrl(): Promise<void> {
    try {
      const absolute =
        typeof window !== "undefined"
          ? new URL(profileUrl, window.location.origin).toString()
          : profileUrl;
      await navigator.clipboard.writeText(absolute);
      setCopyStatus("ok");
      void trackProductEvent({
        eventName: "profile_share_link_copied",
        properties: { surface: "public_player" },
      });
    } catch {
      setCopyStatus("err");
    }
  }

  return (
    <section
      aria-labelledby="player-share-heading"
      className="rounded-[4px] border border-arena-line bg-arena-900 p-4 sm:p-6"
    >
      <h2
        id="player-share-heading"
        className="font-display text-lg font-bold tracking-tight text-paper uppercase"
      >
        Share card
      </h2>
      <p className="mt-1 max-w-2xl text-sm leading-relaxed break-words text-slate-light">
        Download a FRAGIX PNG from this public profile anytime — verification is not required
        to share. The ownership-reviewed badge appears on the card only when a current approval is
        valid. The PNG is a fixed 1080×1080 export, separate from this page layout.
      </p>
      <p className="mt-2 max-w-full font-mono text-xs break-all text-accent-300">{profileUrl}</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] border border-arena-line bg-transparent px-4 py-2 text-sm font-semibold text-paper hover:bg-arena-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper sm:w-auto"
          onClick={() => {
            void copyProfileUrl();
          }}
        >
          Copy profile link
        </button>
        <ShareDownloadButton
          spec={spec}
          label="Download player profile PNG"
          analyticsSurface="public_player"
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
