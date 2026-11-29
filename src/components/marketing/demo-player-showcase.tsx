"use client";

import Image from "next/image";
import { useCallback, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  DEMO_SHOWCASE_PLAYERS,
  wrapShowcaseIndex,
  type DemoShowcasePlayer,
} from "@/config/demo-players";
import { cn } from "@/lib/cn";

const SWIPE_THRESHOLD_PX = 48;

function DemoPlayerCard({
  player,
  priority,
}: {
  player: DemoShowcasePlayer;
  priority: boolean;
}) {
  return (
    <article
      className="bg-arena-900 flex h-full min-w-0 flex-col border border-white/15"
      aria-label={`Fictional showcase profile ${player.handle}`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-arena-950 sm:aspect-square">
        <Image
          src={player.imageSrc}
          alt={player.imageAlt}
          fill
          sizes="(max-width: 640px) 92vw, (max-width: 1024px) 48vw, 420px"
          className="object-cover object-center"
          priority={priority}
        />
        <p className="bg-accent-600 absolute top-3 left-3 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.16em] text-white uppercase">
          {player.statusLabel}
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-1 border-t border-white/10 px-4 py-4 sm:px-5 sm:py-5">
        <p className="text-[11px] font-bold tracking-[0.16em] text-accent-300 uppercase">
          Fictional showcase profile
        </p>
        <h3 className="font-display text-xl font-extrabold tracking-tight text-white uppercase sm:text-2xl">
          {player.handle}
        </h3>
        <dl className="mt-2 space-y-1.5 text-sm text-slate-300">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Game</dt>
            <dd className="font-semibold text-white">{player.game}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Role</dt>
            <dd className="text-right font-semibold text-white">{player.roleLabel}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Region</dt>
            <dd className="text-right">{player.region}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

/** Single-player FRAGIX fictional showcase carousel (all breakpoints). */
export function DemoPlayerShowcase() {
  const labelId = useId();
  const liveId = useId();
  const total = DEMO_SHOWCASE_PLAYERS.length;
  const [index, setIndex] = useState(0);
  const active = DEMO_SHOWCASE_PLAYERS[index] ?? DEMO_SHOWCASE_PLAYERS[0]!;
  const pointerStartX = useRef<number | null>(null);

  const go = useCallback(
    (delta: number) => {
      setIndex((prev) => wrapShowcaseIndex(prev, delta, total));
    },
    [total],
  );

  const goTo = useCallback(
    (next: number) => {
      if (next < 0 || next >= total) {
        return;
      }
      setIndex(next);
    },
    [total],
  );

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(-1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(1);
    }
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>): void {
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    pointerStartX.current = event.clientX;
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>): void {
    const start = pointerStartX.current;
    pointerStartX.current = null;
    if (start === null) {
      return;
    }
    const deltaX = event.clientX - start;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) {
      return;
    }
    go(deltaX < 0 ? 1 : -1);
  }

  function onPointerCancel(): void {
    pointerStartX.current = null;
  }

  return (
    <div className="min-w-0" aria-labelledby={labelId} onKeyDown={onKeyDown}>
      <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-3">
        <div className="min-w-0">
          <p
            id={labelId}
            className="font-display text-lg font-extrabold tracking-tight text-white uppercase sm:text-xl"
          >
            Player spotlight
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Meet the competitive identities shaping the FRAGIX arena.
          </p>
        </div>
      </div>

      <div
        className="relative mx-auto w-full max-w-md touch-pan-y outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        role="group"
        aria-roledescription="carousel"
        aria-label="Fictional showcase player profiles"
      >
        <div
          key={active.id}
          className="motion-safe:transition-opacity motion-safe:duration-300 motion-reduce:transition-none"
        >
          <DemoPlayerCard player={active} priority={index === 0} />
        </div>

        <p id={liveId} className="sr-only" aria-live="polite" aria-atomic="true">
          Showing fictional profile {active.handle}, {active.roleLabel}. Slide {index + 1} of{" "}
          {total}.
        </p>
      </div>

      <div className="mx-auto mt-4 flex w-full max-w-md items-center justify-between gap-2">
        <button
          type="button"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-white/25 px-3 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          onClick={() => {
            go(-1);
          }}
          aria-label="Previous fictional showcase profile"
          aria-controls={liveId}
        >
          Prev
        </button>

        <div className="flex items-center gap-2" role="tablist" aria-label="Showcase profile slides">
          {DEMO_SHOWCASE_PLAYERS.map((player, i) => (
            <button
              key={player.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show ${player.handle}`}
              className={cn(
                "inline-flex min-h-[44px] min-w-[44px] items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
              )}
              onClick={() => {
                goTo(i);
              }}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-2.5 w-2.5 border border-white/40 motion-safe:transition-colors motion-safe:duration-200 motion-reduce:transition-none",
                  i === index ? "border-accent-600 bg-accent-600" : "bg-transparent",
                )}
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-white/25 px-3 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          onClick={() => {
            go(1);
          }}
          aria-label="Next fictional showcase profile"
          aria-controls={liveId}
        >
          Next
        </button>
      </div>

      <p className="mx-auto mt-3 max-w-md text-center text-xs leading-relaxed text-slate-400">
        Fictional showcase profiles — not real FRAGIX members. Swipe or use arrows.
      </p>
    </div>
  );
}
