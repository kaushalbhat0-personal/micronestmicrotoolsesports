"use client";

import { useState } from "react";
import type { CollectibleCardViewModel } from "../domain/card-model";
import "../styles/collectible-card.css";

export type CardDetailPanelProps = {
  card: CollectibleCardViewModel;
};

/** Full highlight / bio copy for detail routes — avoids silent clipping. */
export function CardDetailPanel({ card }: CardDetailPanelProps) {
  const [open, setOpen] = useState(true);
  const fullText = card.highlights.join("\n\n");
  if (!fullText) return null;

  return (
    <section className="cx-root cx-detail-panel" data-testid="collectible-detail-panel">
      <div className="flex items-center justify-between gap-3">
        <h2 className="cx-detail-panel__title">Career highlights</h2>
        <button
          type="button"
          className="rounded-md border border-accent-600/40 px-2.5 py-1 text-xs font-semibold text-accent-400"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          data-testid="collectible-detail-toggle"
        >
          {open ? "Collapse" : "Expand"}
        </button>
      </div>
      {open ? (
        <div className="cx-detail-panel__body">
          {card.previewMode === "admin" ? (
            <p className="mb-2 text-xs uppercase tracking-wide text-accent-400">
              Imported unverified — admin preview only
            </p>
          ) : null}
          <p className="cx-detail-panel__body">{fullText}</p>
        </div>
      ) : (
        <p className="text-sm text-silver-400">Highlights hidden. Expand to read full text.</p>
      )}
    </section>
  );
}
