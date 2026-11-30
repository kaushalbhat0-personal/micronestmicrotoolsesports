// Server-rendered GET form for /tournaments: filtering works without
// JavaScript, the submitted URL is the shareable filter state, and every
// control is labelled. Preserves existing query contracts.

import Link from "next/link";
import { BGMI_REGION_VOCABULARY } from "@/features/player-profile/schemas/game";
import { TOURNAMENT_STATUSES } from "@/features/tournaments/domain/tournament";
import {
  eventStatusLabel,
  regionCodeLabel,
} from "@/features/tournaments/domain/presentation";
import { SUPPORTED_GAMES } from "@/lib/game-catalog/catalog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { TournamentFilters } from "../_lib/query";

interface TournamentFiltersProps {
  filters: TournamentFilters;
}

export function TournamentFilters({ filters }: TournamentFiltersProps) {
  return (
    <form
      method="get"
      action="/tournaments"
      aria-label="Filter tournaments"
      className="grid gap-3 border border-slate-200 bg-paper p-4 sm:grid-cols-2 lg:grid-cols-5"
    >
      <div className="flex flex-col gap-1.5 lg:col-span-2">
        <label htmlFor="tournament-filter-query" className="text-sm font-semibold text-ink-900">
          Search tournaments
        </label>
        <Input
          id="tournament-filter-query"
          name="query"
          type="search"
          autoComplete="off"
          maxLength={120}
          placeholder="Search by tournament name"
          defaultValue={filters.query ?? ""}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="tournament-filter-game" className="text-sm font-semibold text-ink-900">
          Game
        </label>
        <Select id="tournament-filter-game" name="game" defaultValue={filters.game ?? ""}>
          <option value="">All games</option>
          {SUPPORTED_GAMES.map((game) => (
            <option key={game.key} value={game.key}>
              {game.shortName}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="tournament-filter-region" className="text-sm font-semibold text-ink-900">
          Region
        </label>
        <Select id="tournament-filter-region" name="region" defaultValue={filters.region ?? ""}>
          <option value="">All regions</option>
          {BGMI_REGION_VOCABULARY.map((region) => (
            <option key={region} value={region}>
              {regionCodeLabel(region)}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="tournament-filter-status" className="text-sm font-semibold text-ink-900">
          Tournament status
        </label>
        <Select id="tournament-filter-status" name="status" defaultValue={filters.status ?? ""}>
          <option value="">All statuses</option>
          {TOURNAMENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {eventStatusLabel(status)}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-5">
        <button
          type="submit"
          className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
        >
          Apply filters
        </button>
        <Link
          href="/tournaments"
          className="inline-flex min-h-[44px] items-center border border-slate-300 bg-paper px-4 text-sm font-bold tracking-wide text-ink-900 uppercase hover:bg-steel-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
        >
          Reset filters
        </Link>
      </div>
    </form>
  );
}
