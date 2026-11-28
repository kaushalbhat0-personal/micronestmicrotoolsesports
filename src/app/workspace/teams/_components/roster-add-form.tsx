"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import {
  ROSTER_ADD_HINT,
  ROSTER_GAME_ROLES,
  ROSTER_MEMBER_ROLES,
  type RosterPlayerSearchHit,
  type WorkspaceActionState,
} from "@/features/teams/domain/workspace";
import { addTeamRosterMemberAction, searchRosterPlayersAction } from "../actions";

const INITIAL: WorkspaceActionState = { ok: false, message: "" };

export function RosterAddForm({
  teamId,
  existingKeys,
}: {
  teamId: string;
  existingKeys: readonly string[];
}) {
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<RosterPlayerSearchHit[]>([]);
  const [searchMessage, setSearchMessage] = useState("");
  const [selected, setSelected] = useState<RosterPlayerSearchHit | null>(null);
  const [pendingSearch, startSearch] = useTransition();
  const [state, formAction, pendingAdd] = useActionState(addTeamRosterMemberAction, INITIAL);

  const existing = new Set(existingKeys);

  function onSearch(e: FormEvent) {
    e.preventDefault();
    setSelected(null);
    startSearch(async () => {
      const result = await searchRosterPlayersAction(query);
      const filtered = result.hits.filter((hit) => !existing.has(hit.key));
      setHits(filtered);
      if (!result.ok) {
        setSearchMessage(result.message);
        return;
      }
      if (filtered.length === 0 && result.hits.length > 0) {
        setSearchMessage("All matching players are already on this roster.");
        return;
      }
      setSearchMessage(result.message);
    });
  }

  return (
    <section
      aria-labelledby="roster-add-heading"
      className="rounded-lg border border-slate-200 bg-white p-4 sm:p-5"
    >
      <h2 id="roster-add-heading" className="text-lg font-semibold tracking-tight">
        Add a FRAGIX player
      </h2>
      <p className="mt-2 text-sm text-slate-600">{ROSTER_ADD_HINT}</p>

      <form onSubmit={onSearch} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <label htmlFor="roster-search" className="block text-sm font-medium text-slate-800">
            Search by handle or display name
          </label>
          <input
            id="roster-search"
            name="query"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            minLength={2}
            maxLength={32}
            className="mt-1 min-h-11 w-full rounded-md border border-slate-300 px-3 py-2 text-base"
            placeholder="e.g. novaigl"
          />
        </div>
        <button
          type="submit"
          disabled={pendingSearch || query.trim().length < 2}
          className="min-h-11 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pendingSearch ? "Searching…" : "Search"}
        </button>
      </form>

      {searchMessage ? (
        <p role="status" className="mt-3 text-sm text-slate-600">
          {searchMessage}
        </p>
      ) : null}

      {hits.length > 0 ? (
        <ul aria-label="Matching FRAGIX players" className="mt-3 grid gap-2">
          {hits.map((hit) => {
            const isSelected = selected?.key === hit.key;
            return (
              <li key={hit.key}>
                <button
                  type="button"
                  onClick={() => setSelected(hit)}
                  aria-pressed={isSelected}
                  className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-left text-sm ${
                    isSelected
                      ? "border-slate-900 bg-slate-50"
                      : "border-slate-200 hover:border-slate-400"
                  }`}
                >
                  <span className="min-w-0">
                    <span className="font-semibold">@{hit.handle}</span>
                    <span className="mt-0.5 block truncate text-slate-600">{hit.display_name}</span>
                  </span>
                  <span className="shrink-0 text-xs font-medium text-slate-500">
                    {isSelected ? "Selected" : "Select"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}

      {selected ? (
        <form action={formAction} className="mt-4 grid gap-3 border-t border-slate-100 pt-4">
          <input type="hidden" name="team_id" value={teamId} />
          <input type="hidden" name="member_user_id" value={selected.key} />
          <p className="text-sm">
            Adding <span className="font-semibold">@{selected.handle}</span>
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="roster-role" className="block text-sm font-medium">
                Team role
              </label>
              <select
                id="roster-role"
                name="role"
                defaultValue="player"
                className="mt-1 min-h-11 w-full rounded-md border border-slate-300 px-3 text-base"
                aria-describedby="roster-role-help"
              >
                {ROSTER_MEMBER_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
              <p id="roster-role-help" className="mt-1 text-xs text-slate-500">
                Captain cannot be assigned here. Co-captains do not receive management rights yet.
              </p>
            </div>
            <div>
              <label htmlFor="roster-game-role" className="block text-sm font-medium">
                Game role (optional)
              </label>
              <select
                id="roster-game-role"
                name="game_role"
                defaultValue=""
                className="mt-1 min-h-11 w-full rounded-md border border-slate-300 px-3 text-base"
              >
                <option value="">Flexible</option>
                {ROSTER_GAME_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <button
            type="submit"
            disabled={pendingAdd}
            className="min-h-11 rounded-md bg-accent-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {pendingAdd ? "Adding…" : "Add to roster"}
          </button>
          {state.message ? (
            <p role="status" className={state.ok ? "text-sm text-emerald-700" : "text-sm text-red-700"}>
              {state.message}
            </p>
          ) : null}
        </form>
      ) : null}
    </section>
  );
}
