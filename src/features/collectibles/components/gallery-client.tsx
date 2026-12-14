"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { Route } from "next";
import type { CollectibleCardViewModel } from "../domain/card-model";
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
  const [q, setQ] = useState("");
  const [game, setGame] = useState("all");
  const [era, setEra] = useState("all");
  const [rarity, setRarity] = useState("all");

  const games = useMemo(
    () => [...new Set(cards.map((c) => c.gameLabel).filter(Boolean))].sort(),
    [cards],
  );
  const eras = useMemo(
    () => [...new Set(cards.map((c) => c.eraLabel).filter(Boolean))].sort() as string[],
    [cards],
  );
  const rarities = useMemo(
    () =>
      [...new Set(cards.map((c) => c.rarityLabel).filter(Boolean))].sort() as string[],
    [cards],
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return cards.filter((c) => {
      if (game !== "all" && c.gameLabel !== game) return false;
      if (era !== "all" && c.eraLabel !== era) return false;
      if (rarity !== "all" && c.rarityLabel !== rarity) return false;
      if (!needle) return true;
      return (
        c.ign.toLowerCase().includes(needle) ||
        (c.signatureTitle ?? "").toLowerCase().includes(needle) ||
        (c.teamLabel ?? "").toLowerCase().includes(needle)
      );
    });
  }, [cards, q, game, era, rarity]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="flex min-w-[12rem] flex-1 flex-col gap-1 text-sm">
          <span className="text-slate-500">Search</span>
          <input
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={mode === "admin" ? "IGN, title, team…" : "Search cards…"}
          />
        </label>
        <FilterSelect label="Game" value={game} onChange={setGame} options={games} />
        <FilterSelect label="Era" value={era} onChange={setEra} options={eras} />
        <FilterSelect
          label="Rarity"
          value={rarity}
          onChange={setRarity}
          options={rarities}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          {cards.length === 0
            ? mode === "public"
              ? "No published collectibles yet."
              : "No historical cards loaded."
            : "No cards match these filters."}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((card) => (
            <li key={card.slug} className="flex justify-center">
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
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label className="flex min-w-[9rem] flex-col gap-1 text-sm">
      <span className="text-slate-500">{label}</span>
      <select
        className="rounded-md border border-slate-300 bg-white px-3 py-2 text-slate-900"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="all">All</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}
