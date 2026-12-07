"use client";

import Image from "next/image";
import Link from "next/link";
import type { Route } from "next";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  SPOTLIGHT_ROTATE_MS,
  wrapSpotlightIndex,
  type SpotlightPlayer,
} from "@/config/player-spotlight";
import { cn } from "@/lib/cn";
import { MarketingCTA } from "./cta-button";

const SWIPE_THRESHOLD_PX = 48;

function regionLabel(regionCode: string | null): string {
  if (regionCode === null || regionCode.trim() === "") {
    return "—";
  }
  return regionCode
    .split("-")
    .map((part) => (part.length === 0 ? part : part[0]!.toUpperCase() + part.slice(1)))
    .join(" ");
}

function SpotlightAvatar({
  player,
  priority,
}: {
  player: SpotlightPlayer;
  priority: boolean;
}) {
  if (player.avatar_url === null) {
    const initials = player.display_name.trim().slice(0, 2).toUpperCase() || "?";
    return (
      <div
        role="img"
        aria-label={`Avatar placeholder for ${player.display_name}`}
        className="flex h-full w-full items-center justify-center bg-arena-950"
      >
        <span className="font-display text-6xl font-extrabold tracking-tight text-accent-600 uppercase sm:text-7xl">
          {initials}
        </span>
      </div>
    );
  }
  return (
    <Image
      src={player.avatar_url}
      alt={`Portrait of ${player.display_name}`}
      fill
      sizes="(max-width: 640px) 92vw, (max-width: 1024px) 48vw, 420px"
      className="object-cover object-[center_20%]"
      priority={priority}
      unoptimized
    />
  );
}

function SpotlightCard({
  player,
  priority,
}: {
  player: SpotlightPlayer;
  priority: boolean;
}) {
  const profileHref = `/players/${player.handle}` as Route;
  return (
    <article
      className="bg-arena-900 flex h-full min-w-0 flex-col border border-white/15"
      aria-label={`Featured player ${player.display_name}`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-arena-950 sm:aspect-square">
        <SpotlightAvatar player={player} priority={priority} />
        <p className="bg-accent-600 absolute top-3 left-3 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.16em] text-white uppercase">
          Featured
        </p>
      </div>
      <div className="flex flex-1 flex-col gap-1 border-t border-white/10 px-4 py-4 sm:px-5 sm:py-5">
        <p className="text-[11px] font-bold tracking-[0.16em] text-accent-300 uppercase">
          Ownership-reviewed registry player
        </p>
        <h3 className="font-display text-xl font-extrabold tracking-tight text-white uppercase sm:text-2xl">
          <Link
            href={profileHref}
            className="underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {player.display_name}
          </Link>
        </h3>
        <p className="font-mono text-sm text-slate-400">@{player.handle}</p>
        <dl className="mt-2 space-y-1.5 text-sm text-slate-300">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Game</dt>
            <dd className="font-semibold text-white">{player.game_name}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Role</dt>
            <dd className="text-right font-semibold text-white">
              {player.primary_role ?? "Flexible"}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-400">Region</dt>
            <dd className="text-right">{regionLabel(player.region_code)}</dd>
          </div>
        </dl>
        <Link
          href={profileHref}
          className="mt-4 inline-flex min-h-[44px] items-center text-sm font-bold text-accent-300 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          View profile
          <span aria-hidden="true" className="ml-1">
            →
          </span>
        </Link>
      </div>
    </article>
  );
}

function SpotlightEmptyState() {
  return (
    <div className="bg-arena-900 flex min-h-[320px] w-full max-w-md flex-col justify-between border border-white/15 px-5 py-6 lg:ml-auto">
      <div>
        <p className="text-[11px] font-bold tracking-[0.16em] text-accent-300 uppercase">
          Player spotlight
        </p>
        <h3 className="font-display mt-3 text-2xl font-extrabold tracking-tight text-white uppercase">
          Be the first player featured on FRAGIX.
        </h3>
        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          Create your player profile, opt into discovery, and complete BGMI ownership review to
          appear here. Spotlight only features real ownership-reviewed registry players.
        </p>
      </div>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <MarketingCTA href={"/signup?intent=player" as Route}>Create player profile</MarketingCTA>
        <MarketingCTA href="/players" variant="ghost-on-dark">
          Discover players
        </MarketingCTA>
      </div>
    </div>
  );
}

/** Presentational spotlight — empty, one card, or multi-player carousel. */
export function VerifiedPlayerSpotlightView({
  players,
}: {
  players: readonly SpotlightPlayer[];
}) {
  const labelId = useId();
  const liveId = useId();
  const total = players.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const pointerStartX = useRef<number | null>(null);
  const reduceMotionRef = useRef(false);

  const active = players[index] ?? null;

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceMotionRef.current = media.matches;
    const onChange = () => {
      reduceMotionRef.current = media.matches;
    };
    media.addEventListener("change", onChange);
    return () => {
      media.removeEventListener("change", onChange);
    };
  }, []);

  useEffect(() => {
    if (index >= total && total > 0) {
      setIndex(0);
    }
  }, [index, total]);

  const go = useCallback(
    (delta: number) => {
      setIndex((prev) => wrapSpotlightIndex(prev, delta, total));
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

  const rotate = useEffectEvent(() => {
    if (paused || reduceMotionRef.current || total < 2) {
      return;
    }
    go(1);
  });

  useEffect(() => {
    if (total < 2 || paused) {
      return;
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      rotate();
    }, SPOTLIGHT_ROTATE_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [total, paused, rotate]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (total < 2) {
      return;
    }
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
    if (start === null || total < 2) {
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

  if (total === 0 || active === null) {
    return (
      <div className="min-w-0 lg:justify-self-end" aria-labelledby={labelId}>
        <div className="mb-3 flex flex-col gap-1">
          <p
            id={labelId}
            className="font-display text-lg font-extrabold tracking-tight text-white uppercase sm:text-xl"
          >
            Player spotlight
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Ownership-reviewed players from the FRAGIX registry.
          </p>
        </div>
        <SpotlightEmptyState />
      </div>
    );
  }

  const showControls = total > 1;

  return (
    <div
      className="min-w-0 lg:justify-self-end"
      aria-labelledby={labelId}
      onKeyDown={onKeyDown}
      onMouseEnter={() => {
        setPaused(true);
      }}
      onMouseLeave={() => {
        setPaused(false);
      }}
      onFocusCapture={() => {
        setPaused(true);
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <div className="mb-3 flex flex-col gap-1">
        <div className="min-w-0">
          <p
            id={labelId}
            className="font-display text-lg font-extrabold tracking-tight text-white uppercase sm:text-xl"
          >
            Player spotlight
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Ownership-reviewed players from the FRAGIX registry.
          </p>
        </div>
      </div>

      <div
        className="relative w-full max-w-md touch-pan-y outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white lg:ml-auto"
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        role="group"
        aria-roledescription="carousel"
        aria-label="Featured ownership-reviewed players"
      >
        <div
          key={`${active.handle}-${active.game_key}`}
          className="motion-safe:transition-opacity motion-safe:duration-300 motion-reduce:transition-none"
        >
          <SpotlightCard player={active} priority={index === 0} />
        </div>

        <p id={liveId} className="sr-only" aria-live="polite" aria-atomic="true">
          Showing {active.display_name}
          {active.primary_role !== null ? `, ${active.primary_role}` : ""}. Slide {index + 1} of{" "}
          {total}.
        </p>
      </div>

      {showControls ? (
        <div className="mt-4 flex w-full max-w-md items-center justify-between gap-2 lg:ml-auto">
          <button
            type="button"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center border border-white/25 px-3 text-sm font-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={() => {
              go(-1);
            }}
            aria-label="Previous featured player"
            aria-controls={liveId}
          >
            Prev
          </button>

          <div className="flex items-center gap-2" role="tablist" aria-label="Featured player slides">
            {players.map((player, i) => (
              <button
                key={`${player.handle}-${player.game_key}`}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Show ${player.display_name}`}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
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
            aria-label="Next featured player"
            aria-controls={liveId}
          >
            Next
          </button>
        </div>
      ) : null}

      {showControls ? (
        <div className="mt-3 flex w-full max-w-md justify-center lg:ml-auto">
          <button
            type="button"
            className="inline-flex min-h-[44px] items-center border border-white/25 px-4 text-xs font-bold tracking-wide text-white uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            onClick={() => {
              setPaused((value) => !value);
            }}
            aria-pressed={paused}
            aria-controls={liveId}
          >
            {paused ? "Resume slideshow" : "Pause slideshow"}
          </button>
        </div>
      ) : null}

      <p className="mt-3 max-w-md text-center text-xs leading-relaxed text-slate-400 lg:ml-auto">
        Real FRAGIX registry players with approved BGMI ownership review
        {showControls ? ". Swipe, use arrows, or pause autoplay." : "."}
      </p>
    </div>
  );
}
