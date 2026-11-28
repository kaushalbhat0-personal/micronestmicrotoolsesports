"use client";

import { useState } from "react";
import { ShareDownloadButton } from "@/components/shared/share-download-button";
import {
  buildPlayerShareSpec,
  playerPortraitFallback,
  sanitizePublicPortraitUrl,
  type PlayerShareInput,
} from "@/features/player-profile/share/player-card-model";
import {
  studioMuted,
  studioPanel,
  studioSecondaryBtn,
} from "./classes";

export function LiveCardPreview({
  input,
  ownershipReviewed = false,
  collapsible = false,
}: {
  input: PlayerShareInput;
  ownershipReviewed?: boolean | undefined;
  /** Mobile: start collapsed behind a disclosure. */
  collapsible?: boolean | undefined;
}) {
  const [open, setOpen] = useState(!collapsible);
  const spec = buildPlayerShareSpec(input, { ownershipReviewed });
  const portraitUrl = sanitizePublicPortraitUrl(input.avatar_url);
  const monogram = playerPortraitFallback(input.display_name);

  async function copyProfileUrl(): Promise<void> {
    try {
      const absolute =
        typeof window !== "undefined"
          ? new URL(input.profileUrl, window.location.origin).toString()
          : input.profileUrl;
      await navigator.clipboard.writeText(absolute);
    } catch {
      // Clipboard may be denied; Export PNG remains available.
    }
  }

  const card = (
    <div className="overflow-hidden rounded-[4px] border border-arena-line bg-arena-950">
      <div className="h-1.5 bg-accent-600" aria-hidden="true" />
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-[11px] font-semibold tracking-[0.14em] text-accent-300 uppercase">
              {spec.eyebrow}
            </p>
            <p className="font-display mt-2 text-2xl font-bold tracking-tight text-paper uppercase">
              {input.display_name}
            </p>
            <p className="mt-1 text-sm text-slate-light">
              {input.game_name} · @{input.handle}
            </p>
          </div>
          {portraitUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- public avatar only
            <img
              src={portraitUrl}
              alt=""
              width={72}
              height={72}
              className="size-[72px] shrink-0 rounded-[8px] border border-arena-line object-cover"
            />
          ) : (
            <div
              className="flex size-[72px] shrink-0 items-center justify-center rounded-[8px] border border-arena-line bg-arena-800 font-display text-xl font-bold text-paper"
              aria-hidden="true"
            >
              {monogram}
            </div>
          )}
        </div>
        <dl className="mt-4 grid gap-2 text-sm">
          <div className="flex justify-between gap-3 border-t border-arena-line pt-2">
            <dt className="text-slate-light">IGN</dt>
            <dd className="text-right font-medium text-paper">{input.ign}</dd>
          </div>
          {input.primary_role ? (
            <div className="flex justify-between gap-3 border-t border-arena-line pt-2">
              <dt className="text-slate-light">Primary role</dt>
              <dd className="text-right font-medium text-paper">{input.primary_role}</dd>
            </div>
          ) : null}
          {input.region_code || input.country_code ? (
            <div className="flex justify-between gap-3 border-t border-arena-line pt-2">
              <dt className="text-slate-light">Region</dt>
              <dd className="text-right font-medium text-paper">
                {[input.region_code, input.country_code].filter(Boolean).join(" · ")}
              </dd>
            </div>
          ) : null}
        </dl>
        <p className={`mt-4 text-xs ${studioMuted}`}>{spec.disclaimer}</p>
        <p className="mt-1 text-[10px] tracking-wide text-slate-mid uppercase">FRAGIX</p>
      </div>
    </div>
  );

  return (
    <aside
      aria-labelledby="live-card-preview-heading"
      className={`${studioPanel} lg:sticky lg:top-6`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            id="live-card-preview-heading"
            className="font-display text-lg font-bold tracking-tight text-paper uppercase"
          >
            Live player card
          </h2>
          <p className={`mt-1 ${studioMuted}`}>
            Public projection only. Private Player ID and ownership evidence never appear here.
          </p>
        </div>
        {collapsible ? (
          <button
            type="button"
            className={studioSecondaryBtn}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Hide" : "Show"}
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="mt-4 space-y-4">
          {card}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={studioSecondaryBtn}
              onClick={() => {
                void copyProfileUrl();
              }}
            >
              Copy profile link
            </button>
            <ShareDownloadButton
              spec={spec}
              label="Export PNG"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-accent-600 px-4 py-2 text-sm font-semibold text-paper hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper disabled:opacity-50"
            />
          </div>
        </div>
      ) : null}
    </aside>
  );
}
