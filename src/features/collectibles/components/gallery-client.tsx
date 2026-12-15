"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import type { CollectibleCardViewModel } from "../domain/card-model";
import {
  COLLECTIBLE_GALLERY_FILTER_ALL,
  defaultCollectibleGalleryFilters,
  filterCollectibleCards,
  uniqueSortedLabels,
} from "../domain/gallery-filter";
import { CollectibleCard } from "./collectible-card";

export type GalleryClientProps = {
  cards: CollectibleCardViewModel[];
  mode: "admin" | "public";
  detailBasePath: string;
};

export function GalleryClient({
  cards,
  mode,
  detailBasePath,
}: GalleryClientProps) {
  const [query, setQuery] = useState("");
  const [game, setGame] = useState<string>(COLLECTIBLE_GALLERY_FILTER_ALL);
  const [era, setEra] = useState<string>(COLLECTIBLE_GALLERY_FILTER_ALL);
  const [rarity, setRarity] = useState<string>(COLLECTIBLE_GALLERY_FILTER_ALL);

  const games = useMemo(
    () => uniqueSortedLabels(cards.map((c) => c.gameLabel)),
    [cards],
  );
  const eras = useMemo(
    () => uniqueSortedLabels(cards.map((c) => c.eraLabel)),
    [cards],
  );
  const rarities = useMemo(
    () => uniqueSortedLabels(cards.map((c) => c.rarityLabel)),
    [cards],
  );

  const filtered = useMemo(
    () => filterCollectibleCards(cards, { query, game, era, rarity }),
    [cards, query, game, era, rarity],
  );

  const filtersActive =
    query.trim().length > 0 ||
    game !== COLLECTIBLE_GALLERY_FILTER_ALL ||
    era !== COLLECTIBLE_GALLERY_FILTER_ALL ||
    rarity !== COLLECTIBLE_GALLERY_FILTER_ALL;

  const controlClass =
    mode === "public"
      ? "rounded-md border border-arena-line bg-arena-900 px-3 py-2 text-silver-100 placeholder:text-silver-400"
      : "rounded-md border border-slate-600 bg-arena-900 px-3 py-2 text-silver-100 placeholder:text-slate-500";

  const labelClass =
    mode === "public" ? "text-silver-400" : "text-slate-400";

  function clearFilters() {
    const next = defaultCollectibleGalleryFilters();
    setQuery(next.query);
    setGame(next.game);
    setEra(next.era);
    setRarity(next.rarity);
  }

  return (
    <div className="cx-gallery space-y-6" data-testid="collectibles-gallery">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-sm">
          <span className={labelClass}>Search</span>
          <input
            data-testid="collectibles-search"
            className={controlClass}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onInput={(e) => setQuery(e.currentTarget.value)}
            placeholder={
              mode === "admin" ? "IGN, title, team…" : "Search cards…"
            }
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <FilterSelect
          label="Game"
          testId="collectibles-filter-game"
          value={game}
          onChange={setGame}
          options={games}
          className={controlClass}
          labelClass={labelClass}
        />
        <FilterSelect
          label="Era"
          testId="collectibles-filter-era"
          value={era}
          onChange={setEra}
          options={eras}
          className={controlClass}
          labelClass={labelClass}
        />
        <FilterSelect
          label="Rarity"
          testId="collectibles-filter-rarity"
          value={rarity}
          onChange={setRarity}
          options={rarities}
          className={controlClass}
          labelClass={labelClass}
        />
        {filtersActive ? (
          <button
            type="button"
            data-testid="collectibles-clear-filters"
            className="rounded-md border border-accent-600/50 px-3 py-2 text-sm font-semibold text-accent-400 hover:bg-arena-800"
            onClick={clearFilters}
          >
            Clear
          </button>
        ) : null}
      </div>

      <p
        className={`text-sm ${labelClass}`}
        data-testid="collectibles-result-count"
        aria-live="polite"
      >
        Showing {filtered.length} of {cards.length}
        {filtersActive ? " (filtered)" : ""}
      </p>

      {filtered.length === 0 ? (
        <p
          className={
            mode === "public"
              ? "rounded-lg border border-dashed border-arena-line bg-arena-900/60 p-8 text-center text-sm text-silver-400"
              : "rounded-lg border border-dashed border-slate-600 p-8 text-center text-sm text-slate-400"
          }
          data-testid="collectibles-empty"
        >
          {cards.length === 0
            ? mode === "public"
              ? "No published collectibles yet."
              : "No historical cards loaded."
            : "No cards match these filters."}
        </p>
      ) : (
        <ul
          className="cx-gallery__grid grid grid-cols-1 justify-items-center gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          data-testid="collectibles-card-grid"
        >
          {filtered.map((card) => (
            <li
              key={card.slug}
              className="w-full max-w-[320px]"
              data-testid="collectibles-card-item"
              data-ign={card.ign}
            >
              <Link
                href={
                  `${detailBasePath}/${encodeURIComponent(card.slug)}` as Route
                }
                className="block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
              >
                <CollectibleCard card={card} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FilterSelect({
  label,
  testId,
  value,
  onChange,
  options,
  className,
  labelClass,
}: {
  label: string;
  testId: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  className: string;
  labelClass: string;
}) {
  return (
    <label className="flex min-w-[9rem] flex-col gap-1 text-sm">
      <span className={labelClass}>{label}</span>
      <select
        data-testid={testId}
        className={className}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value={COLLECTIBLE_GALLERY_FILTER_ALL}>All</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
