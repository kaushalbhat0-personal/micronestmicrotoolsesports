"use client";

import {
  PLAYER_KIND_LABELS,
  PLAYER_KINDS,
  TEAM_SITUATION_LABELS,
  TEAM_SITUATIONS,
  type PlayerKind,
  type TeamSituation,
} from "../domain/player-intent";

const cardClass =
  "flex cursor-pointer gap-3 rounded-[4px] border border-arena-line bg-arena-800 p-3 text-left transition-colors has-[:checked]:border-accent-600 has-[:checked]:bg-accent-600/10 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-paper sm:p-4";

const KIND_HELP: Record<PlayerKind, string> = {
  competitive: "I play scrims, tournaments, and competitive matches.",
  aspiring: "I want to improve and find a path into competitive play.",
  casual: "I play for fun and want friends or a community.",
};

export function PlayerKindRadioGroup({
  name = "player_kind",
  defaultValue = null,
  allowClear = false,
}: {
  name?: string;
  defaultValue?: PlayerKind | null;
  allowClear?: boolean;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="text-[11px] font-medium tracking-[0.08em] text-slate-light uppercase">
        What kind of player are you?
      </legend>
      <div className="mt-2 grid gap-2" role="radiogroup" aria-label="Player kind">
        {PLAYER_KINDS.map((kind) => (
          <label key={kind} className={cardClass}>
            <input
              type="radio"
              name={name}
              value={kind}
              defaultChecked={defaultValue === kind}
              className="mt-1 size-4 shrink-0 accent-accent-600"
            />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-paper">
                {PLAYER_KIND_LABELS[kind]}
              </span>
              <span className="mt-0.5 block text-xs text-slate-light">
                {KIND_HELP[kind]}
              </span>
            </span>
          </label>
        ))}
        {allowClear ? (
          <label className={cardClass}>
            <input
              type="radio"
              name={name}
              value=""
              defaultChecked={defaultValue === null}
              className="mt-1 size-4 shrink-0 accent-accent-600"
            />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-paper">
                Prefer not to say
              </span>
              <span className="mt-0.5 block text-xs text-slate-light">
                Clear this preference. You can set it again anytime.
              </span>
            </span>
          </label>
        ) : null}
      </div>
    </fieldset>
  );
}

export function TeamSituationRadioGroup({
  name = "team_situation",
  defaultValue = null,
  allowClear = false,
}: {
  name?: string;
  defaultValue?: TeamSituation | null;
  allowClear?: boolean;
}) {
  return (
    <fieldset className="grid gap-2">
      <legend className="text-[11px] font-medium tracking-[0.08em] text-slate-light uppercase">
        What&apos;s your current team situation?
      </legend>
      <div
        className="mt-2 grid gap-2"
        role="radiogroup"
        aria-label="Team situation"
      >
        {TEAM_SITUATIONS.map((situation) => (
          <label key={situation} className={cardClass}>
            <input
              type="radio"
              name={name}
              value={situation}
              defaultChecked={defaultValue === situation}
              className="mt-1 size-4 shrink-0 accent-accent-600"
            />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-paper">
                {TEAM_SITUATION_LABELS[situation]}
              </span>
            </span>
          </label>
        ))}
        {allowClear ? (
          <label className={cardClass}>
            <input
              type="radio"
              name={name}
              value=""
              defaultChecked={defaultValue === null}
              className="mt-1 size-4 shrink-0 accent-accent-600"
            />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-paper">
                Prefer not to say
              </span>
              <span className="mt-0.5 block text-xs text-slate-light">
                Clear this preference. You can set it again anytime.
              </span>
            </span>
          </label>
        ) : null}
      </div>
    </fieldset>
  );
}
