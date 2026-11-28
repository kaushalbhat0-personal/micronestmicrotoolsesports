// Server-rendered GET form for /teams: filtering works without JavaScript.
// Touch targets meet 44px; query semantics unchanged (P23-B).

import Link from "next/link";
import { BGMI_REGION_VOCABULARY } from "@/features/player-profile/schemas/game";
import { SUPPORTED_GAMES } from "@/lib/game-catalog/catalog";
import type { TeamsFilters } from "../_lib/query";

interface TeamFiltersProps {
  filters: TeamsFilters;
}

const fieldClass =
  "min-h-[44px] w-full rounded-none border border-slate-deep/30 bg-paper px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent-600";

export function TeamFilters({ filters }: TeamFiltersProps) {
  return (
    <form
      method="get"
      action="/teams"
      aria-label="Filter teams"
      className="grid gap-3 border border-slate-deep/20 bg-paper p-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div className="flex flex-col gap-1 lg:col-span-2">
        <label
          htmlFor="team-filter-query"
          className="text-[11px] font-bold tracking-[0.12em] text-ink-600 uppercase"
        >
          Search teams
        </label>
        <input
          id="team-filter-query"
          name="query"
          type="search"
          autoComplete="off"
          maxLength={120}
          placeholder="Team name or slug"
          defaultValue={filters.query ?? ""}
          className={fieldClass}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label
          htmlFor="team-filter-game"
          className="text-[11px] font-bold tracking-[0.12em] text-ink-600 uppercase"
        >
          Game
        </label>
        <select
          id="team-filter-game"
          name="game"
          defaultValue={filters.game ?? ""}
          className={fieldClass}
        >
          <option value="">All games</option>
          {SUPPORTED_GAMES.map((game) => (
            <option key={game.key} value={game.key}>
              {game.shortName}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label
          htmlFor="team-filter-region"
          className="text-[11px] font-bold tracking-[0.12em] text-ink-600 uppercase"
        >
          Region
        </label>
        <select
          id="team-filter-region"
          name="region"
          defaultValue={filters.region ?? ""}
          className={fieldClass}
        >
          <option value="">All regions</option>
          {BGMI_REGION_VOCABULARY.map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row lg:col-span-4">
        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center justify-center bg-arena-950 px-4 text-sm font-bold tracking-wide text-paper uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
        >
          Apply filters
        </button>
        <Link
          href="/teams"
          className="inline-flex min-h-[44px] items-center justify-center border border-slate-deep/30 bg-paper px-4 text-sm font-bold tracking-wide text-ink-900 uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
        >
          Reset filters
        </Link>
      </div>
    </form>
  );
}
