"use client";

import Image from "next/image";
import { useId, useState } from "react";
import { DEMO_SHOWCASE_PLAYERS } from "@/config/demo-players";
import { cn } from "@/lib/cn";

function DemoCard({
  player,
}: {
  player: (typeof DEMO_SHOWCASE_PLAYERS)[number];
}) {
  return (
    <article
      className="bg-arena-900 flex h-full min-w-0 flex-col border border-white/15"
      aria-label={`Demo profile ${player.handle}`}
    >
      <div className="relative aspect-square w-full overflow-hidden bg-arena-950">
        <Image
          src={player.imageSrc}
          alt={player.imageAlt}
          fill
          sizes="(max-width: 640px) 80vw, (max-width: 1024px) 40vw, 220px"
          className="object-cover object-center"
          priority={player.id === "demo-igl"}
        />
      </div>
      <div className="flex flex-1 flex-col gap-1 border-t border-white/10 px-3 py-3">
        <p className="text-[10px] font-bold tracking-[0.16em] text-accent-300 uppercase">
          {player.statusLabel}
        </p>
        <h3 className="font-display text-base font-extrabold tracking-tight text-white uppercase">
          {player.handle}
        </h3>
        <dl className="mt-1 space-y-0.5 text-xs text-slate-300">
          <div className="flex justify-between gap-2">
            <dt className="text-slate-400">Game</dt>
            <dd>{player.game}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-400">Role</dt>
            <dd className="text-right">{player.roleLabel}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-slate-400">Region</dt>
            <dd className="text-right">{player.region}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

/** Four illustrative demo portraits — desktop grid, mobile carousel. */
export function DemoPlayerShowcase() {
  const labelId = useId();
  const [index, setIndex] = useState(0);
  const total = DEMO_SHOWCASE_PLAYERS.length;
  const active = DEMO_SHOWCASE_PLAYERS[index] ?? DEMO_SHOWCASE_PLAYERS[0]!;

  function go(delta: number): void {
    setIndex((prev) => (prev + delta + total) % total);
  }

  return (
    <div className="min-w-0" aria-labelledby={labelId}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p id={labelId} className="text-xs font-bold tracking-[0.16em] text-slate-300 uppercase">
          Illustrative roster — not real athletes
        </p>
        <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
          Demo only
        </p>
      </div>

      {/* Desktop / tablet grid */}
      <ul className="hidden gap-3 sm:grid sm:grid-cols-2 lg:grid-cols-4">
        {DEMO_SHOWCASE_PLAYERS.map((player) => (
          <li key={player.id} className="min-w-0">
            <DemoCard player={player} />
          </li>
        ))}
      </ul>

      {/* Mobile carousel */}
      <div className="sm:hidden">
        <DemoCard player={active} />
        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-white/25 px-3 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={() => {
              go(-1);
            }}
            aria-label="Previous demo player"
          >
            Prev
          </button>
          <div className="flex gap-1.5" role="tablist" aria-label="Demo player slides">
            {DEMO_SHOWCASE_PLAYERS.map((player, i) => (
              <button
                key={player.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show ${player.handle}`}
                className={cn(
                  "h-2.5 w-2.5 rounded-none border border-white/40",
                  i === index ? "bg-accent-600 border-accent-600" : "bg-transparent",
                )}
                onClick={() => {
                  setIndex(i);
                }}
              />
            ))}
          </div>
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-white/25 px-3 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={() => {
              go(1);
            }}
            aria-label="Next demo player"
          >
            Next
          </button>
        </div>
        <p className="mt-2 text-center text-xs text-slate-400">
          {index + 1} / {total} — swipe via controls
        </p>
      </div>
    </div>
  );
}
