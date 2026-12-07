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

/**
 * CSS approximation of Share Kit P18 C+ player card.
 * Deliberate differences vs 1080 PNG: scaled typography, no canvas font metrics,
 * responsive stacking on narrow widths (P19). Hierarchy and field order match.
 */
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
  const subtitleParts = (spec.subtitle ?? "").split("·").map((p) => p.trim());
  const gameLabel = subtitleParts[0] ?? input.game_name;
  const handleLabel =
    subtitleParts.length > 1 ? subtitleParts.slice(1).join(" · ") : `@${input.handle}`;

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

  const portrait = portraitUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- public avatar only
    <img
      src={portraitUrl}
      alt=""
      width={112}
      height={112}
      className="size-24 shrink-0 rounded-[8px] border border-arena-line bg-arena-800 object-cover object-center sm:size-28 md:size-[112px]"
    />
  ) : (
    <div
      className="flex size-24 shrink-0 items-center justify-center rounded-[8px] border border-arena-line bg-arena-800 font-display text-2xl font-bold text-paper sm:size-28 md:size-[112px]"
      aria-hidden="true"
    >
      {monogram}
    </div>
  );

  const card = (
    <div className="relative min-w-0 overflow-hidden rounded-[4px] border border-arena-line bg-arena-950">
      <div
        className="pointer-events-none absolute inset-[10px] border border-white/10 max-sm:inset-2"
        aria-hidden="true"
      />
      <div className="relative p-3 sm:p-5">
        <header className="flex items-start justify-between gap-3 border-b border-arena-line pb-3">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="relative flex size-7 shrink-0 items-center justify-center rounded-[3px] border border-arena-line bg-arena-950 font-display text-xs font-bold text-paper"
              aria-hidden="true"
            >
              F
              <span className="absolute inset-x-1 bottom-0.5 h-0.5 bg-accent-600" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-[11px] font-bold tracking-[0.12em] text-paper uppercase">
                FRAGIX
                <span className="ml-2 font-sans font-medium tracking-[0.14em] text-slate-light">
                  Player Identity
                </span>
              </p>
            </div>
          </div>
          <p className="hidden text-[10px] tracking-[0.12em] text-slate-light uppercase sm:block">
            Global Esports Network
          </p>
        </header>

        {/* Mobile: stacked. sm+: horizontal C+ hero. */}
        <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:gap-4">
          {portrait}
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <p className="flex items-center justify-center gap-2 text-[10px] font-semibold tracking-[0.14em] text-accent-300 uppercase sm:justify-start">
              <span className="inline-block h-0.5 w-4 bg-accent-600" aria-hidden="true" />
              {spec.eyebrow}
            </p>
            <p className="font-display mt-2 text-[clamp(1.25rem,4.5vw,1.75rem)] leading-[0.95] font-bold tracking-tight break-words text-paper uppercase">
              {spec.title}
            </p>
            <div className="mt-2 h-0.5 w-16 bg-accent-600 max-sm:mx-auto" aria-hidden="true" />
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span className="max-w-full text-sm font-medium break-all text-paper">
                {handleLabel}
              </span>
              <span className="rounded-[4px] border border-arena-line px-2 py-0.5 text-[10px] tracking-[0.1em] text-slate-light uppercase">
                {gameLabel}
              </span>
            </div>
          </div>
        </div>

        {spec.rows.length > 0 ? (
          <dl className="mt-4 grid grid-cols-1 gap-x-3 gap-y-3 border-y border-arena-line py-3 min-[360px]:grid-cols-2 md:grid-cols-4">
            {spec.rows.map((row) => {
              const isRole = row.label.toLowerCase().includes("role");
              return (
                <div key={row.label} className="min-w-0">
                  <dt className="text-[10px] tracking-[0.12em] text-slate-light uppercase">
                    {row.label}
                  </dt>
                  <dd
                    className={`font-display mt-1 text-sm font-semibold break-words uppercase ${
                      isRole ? "text-accent-300" : "text-paper"
                    }`}
                  >
                    {isRole ? (
                      <span
                        className="mr-1.5 inline-block size-1.5 bg-accent-600"
                        aria-hidden="true"
                      />
                    ) : null}
                    {row.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : null}

        <footer className="mt-3 space-y-2">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="font-display text-xs font-bold tracking-[0.1em] text-paper uppercase">
                FRAGIX
              </p>
              <p className="text-[10px] tracking-[0.08em] text-slate-light uppercase">
                Where Competition Connects
              </p>
            </div>
            <p className="max-w-full rounded-[4px] border border-accent-600/40 px-2 py-1 font-mono text-[10px] break-all text-accent-300">
              {spec.destinationLabel}
            </p>
          </div>
          <p className={`break-words text-[11px] leading-snug ${studioMuted}`}>
            {spec.disclaimer}
          </p>
        </footer>
      </div>
    </div>
  );

  return (
    <aside
      aria-labelledby="live-card-preview-heading"
      className={`${studioPanel} studio-preview-dock`}
    >
      <div
        className={
          collapsible
            ? "flex flex-col gap-3"
            : "flex items-start justify-between gap-3"
        }
      >
        <div className="min-w-0">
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
            className={`${studioSecondaryBtn} w-full`}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Hide Player Card Preview" : "Show Player Card Preview"}
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="mt-4 min-w-0 space-y-4">
          {card}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              className={`${studioSecondaryBtn} w-full sm:w-auto`}
              onClick={() => {
                void copyProfileUrl();
              }}
            >
              Copy profile link
            </button>
            <ShareDownloadButton
              spec={spec}
              label="Export PNG"
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[4px] bg-accent-600 px-4 py-2 text-sm font-semibold text-paper hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper disabled:opacity-50 sm:w-auto"
            />
          </div>
        </div>
      ) : null}
    </aside>
  );
}
