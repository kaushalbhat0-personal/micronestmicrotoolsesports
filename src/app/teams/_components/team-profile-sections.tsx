// Public team detail — Competitive Arena composition (P23-A).
// Renders ONLY public detail fields. Roster identities stay member-private:
// count + explicit privacy note only. Levels remain self-reported.

import Link from "next/link";
import type { PublicTeamDetail } from "@/features/teams/domain/team-directory";
import { SELF_REPORTED_LEVEL_NOTE } from "@/features/teams/domain/levels";
import { getGameByKey } from "@/lib/game-catalog/catalog";
import { TeamAvatar } from "./team-card";

function gameDisplayName(gameKey: string): string {
  return getGameByKey(gameKey)?.name ?? gameKey;
}

export function TeamProfileSections({ card }: { card: PublicTeamDetail }) {
  const attrs: Array<{ label: string; value: string; accent?: boolean }> = [
    { label: "Game", value: gameDisplayName(card.game_key) },
    { label: "Region", value: card.region_code },
    {
      label: "Current level",
      value: `${card.current_level} (self-reported)`,
    },
    {
      label: "Target level",
      value: `${card.target_level} (self-reported)`,
      accent: true,
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
      <section
        aria-labelledby="team-heading"
        className="relative overflow-hidden rounded-[4px] border border-arena-line bg-arena-900"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(200,16,46,0.14),transparent_55%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[10px] border border-white/10 max-sm:inset-2"
        />

        <div className="relative p-4 sm:p-6 md:p-8">
          <header className="mb-5 flex items-center justify-between gap-3 border-b border-arena-line pb-3 sm:mb-6">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="relative flex size-7 shrink-0 items-center justify-center rounded-[3px] border border-arena-line bg-arena-950 font-display text-xs font-bold text-paper"
                aria-hidden="true"
              >
                F
                <span className="absolute inset-x-1 bottom-0.5 h-0.5 bg-accent-600" />
              </span>
              <p className="min-w-0 font-display text-[11px] font-bold tracking-[0.12em] text-paper uppercase sm:text-xs">
                FRAGIX
                <span className="ml-2 font-sans font-medium tracking-[0.14em] text-slate-light">
                  Team Identity
                </span>
              </p>
            </div>
            <p className="hidden text-[10px] tracking-[0.12em] text-slate-light uppercase sm:block">
              Global Esports Network
            </p>
          </header>

          <div className="flex flex-col gap-5 min-[480px]:flex-row min-[480px]:items-start min-[480px]:gap-6">
            <div className="mx-auto shrink-0 min-[480px]:mx-0">
              <div className="size-28 overflow-hidden rounded-[8px] border border-arena-line sm:size-32 md:size-36">
                <TeamAvatar name={card.name} className="!size-full !text-4xl" />
              </div>
            </div>

            <div className="min-w-0 flex-1 text-center min-[480px]:text-left">
              <p className="flex items-center justify-center gap-2 text-[10px] font-semibold tracking-[0.14em] text-accent-300 uppercase min-[480px]:justify-start">
                <span className="inline-block h-0.5 w-4 bg-accent-600" aria-hidden="true" />
                Competitive roster
              </p>
              <h1
                id="team-heading"
                className="font-display mt-2 text-[clamp(1.75rem,6vw,3.25rem)] leading-[0.95] font-bold tracking-tight break-words text-paper uppercase"
              >
                {card.name}
              </h1>
              <div className="mt-2 h-0.5 w-16 bg-accent-600 max-[479px]:mx-auto" aria-hidden="true" />
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 min-[480px]:justify-start">
                <p className="max-w-full text-sm font-medium break-all text-paper sm:text-base">
                  @{card.slug}
                </p>
                <span className="rounded-[4px] border border-arena-line px-2 py-0.5 text-[10px] tracking-[0.1em] text-slate-light uppercase">
                  {gameDisplayName(card.game_key)}
                </span>
                <span className="rounded-[4px] border border-arena-line px-2 py-0.5 text-[10px] tracking-[0.1em] text-slate-light uppercase">
                  {card.region_code}
                </span>
                <span
                  className={
                    card.recruiting
                      ? "rounded-[4px] border border-success/40 bg-success/15 px-2 py-0.5 text-[10px] font-semibold tracking-[0.1em] text-success uppercase"
                      : "rounded-[4px] border border-arena-line px-2 py-0.5 text-[10px] tracking-[0.1em] text-slate-light uppercase"
                  }
                >
                  {card.recruiting ? "Recruiting" : "Not recruiting"}
                </span>
              </div>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-3 border-y border-arena-line py-4 min-[360px]:grid-cols-2 md:grid-cols-4 md:gap-4">
            {attrs.map((row) => (
              <div key={row.label} className="min-w-0">
                <dt className="text-[10px] tracking-[0.12em] text-slate-light uppercase sm:text-[11px]">
                  {row.label}
                </dt>
                <dd
                  className={`font-display mt-1 text-sm font-semibold break-words uppercase sm:text-base ${
                    row.accent ? "text-accent-300" : "text-paper"
                  }`}
                  title={
                    row.label.includes("level") ? SELF_REPORTED_LEVEL_NOTE : undefined
                  }
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-[11px] leading-snug text-slate-light">{SELF_REPORTED_LEVEL_NOTE}</p>
        </div>
      </section>

      <section
        aria-labelledby="team-about-heading"
        className="rounded-[4px] border border-arena-line bg-arena-900 p-4 sm:p-6"
      >
        <h2
          id="team-about-heading"
          className="font-display text-lg font-bold tracking-tight text-paper uppercase"
        >
          About
        </h2>
        {card.description !== null && card.description.trim() !== "" ? (
          <p className="mt-2 max-w-2xl text-sm leading-6 break-words whitespace-pre-line text-steel-100">
            {card.description}
          </p>
        ) : (
          <p className="mt-2 text-sm text-slate-light">No description provided yet.</p>
        )}
      </section>

      <section
        aria-labelledby="team-roster-heading"
        className="rounded-[4px] border border-arena-line bg-arena-900 p-4 sm:p-6"
      >
        <h2
          id="team-roster-heading"
          className="font-display text-lg font-bold tracking-tight text-paper uppercase"
        >
          Roster
        </h2>
        <p className="mt-2 text-sm font-semibold text-paper">
          {card.member_count} {card.member_count === 1 ? "member" : "members"}
        </p>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-light">
          Member names stay private to the team. Public roster identities are not shown on this
          page.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link
            href="/players"
            className="inline-flex min-h-[44px] items-center justify-center border border-arena-line px-4 text-sm font-bold text-paper underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
          >
            Discover players
          </Link>
          <Link
            href="/teams/new"
            className="inline-flex min-h-[44px] items-center justify-center bg-accent-600 px-4 text-sm font-bold text-paper focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper"
          >
            Create a team
          </Link>
        </div>
      </section>
    </div>
  );
}
