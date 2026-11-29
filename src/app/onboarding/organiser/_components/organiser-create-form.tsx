"use client";

import Link from "next/link";
import type { Route } from "next";
import { useActionState } from "react";
import { BGMI_REGION_VOCABULARY } from "@/features/player-profile/schemas/game";
import {
  ORGANIZER_SELF_CREATE_ENABLED,
  ORGANIZER_SELF_CREATE_HINT,
} from "@/features/organizers/domain/organizer";
import { ORGANIZER_TYPES, organizerTypeLabel } from "@/features/organizers/domain/organizer-type";
import { SUPPORTED_GAMES } from "@/lib/game-catalog/catalog";
import { createOrganizerAction } from "@/app/workspace/organizer/actions";
import type { OrganizerWorkspaceActionState } from "@/app/workspace/organizer/_lib/boundary";

const fieldClass =
  "min-h-[44px] w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900";

const labelClass = "text-sm font-medium text-slate-800";

const initialState: OrganizerWorkspaceActionState = { ok: false, message: "" };

export function OrganiserCreateForm() {
  const [state, formAction, pending] = useActionState(createOrganizerAction, initialState);

  return (
    <div>
      <form
        action={formAction}
        aria-label="Create an organiser"
        aria-describedby="organiser-form-boundary"
        className="grid gap-4"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="organiser-name" className={labelClass}>
              Organiser name
            </label>
            <input
              id="organiser-name"
              name="name"
              type="text"
              autoComplete="organization"
              maxLength={80}
              minLength={2}
              required
              placeholder="e.g. Nova Events"
              className={fieldClass}
            />
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="organiser-slug" className={labelClass}>
              Public slug
            </label>
            <input
              id="organiser-slug"
              name="slug"
              type="text"
              autoComplete="off"
              maxLength={80}
              minLength={2}
              required
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              placeholder="e.g. nova-events"
              aria-describedby="organiser-slug-hint"
              className={fieldClass}
            />
            <p id="organiser-slug-hint" className="text-xs text-slate-500">
              Lowercase words joined by hyphens. Permanent after creation.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1">
            <label htmlFor="organiser-type" className={labelClass}>
              Organiser type
            </label>
            <select
              id="organiser-type"
              name="organizerType"
              className={fieldClass}
              defaultValue="independent"
              required
            >
              {ORGANIZER_TYPES.map((type) => (
                <option key={type} value={type}>
                  {organizerTypeLabel(type)}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor="organiser-region" className={labelClass}>
              Region
            </label>
            <select
              id="organiser-region"
              name="regionCode"
              className={fieldClass}
              defaultValue=""
              required
            >
              <option value="" disabled>
                Select a region
              </option>
              {BGMI_REGION_VOCABULARY.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="organiser-games" className={labelClass}>
            Games
          </label>
          <input
            id="organiser-games"
            name="gameKeys"
            type="text"
            defaultValue={SUPPORTED_GAMES[0]?.key ?? "bgmi"}
            required
            aria-describedby="organiser-games-hint"
            className={fieldClass}
          />
          <p id="organiser-games-hint" className="text-xs text-slate-500">
            Comma-separated game keys. Currently supported:{" "}
            {SUPPORTED_GAMES.map((g) => g.key).join(", ") || "bgmi"}.
          </p>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="organiser-description" className={labelClass}>
            Description <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <textarea
            id="organiser-description"
            name="description"
            maxLength={1000}
            rows={4}
            className={fieldClass}
            placeholder="How you run competitions on FRAGIX."
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="organiser-website" className={labelClass}>
            Website <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <input
            id="organiser-website"
            name="websiteUrl"
            type="url"
            inputMode="url"
            placeholder="https://"
            className={fieldClass}
          />
        </div>

        <div>
          <button
            type="submit"
            disabled={pending || !ORGANIZER_SELF_CREATE_ENABLED}
            className="min-h-[44px] rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {pending ? "Creating…" : "Create organiser"}
          </button>
        </div>
      </form>

      {state.message ? (
        <div
          role={state.ok ? "status" : "alert"}
          className={`mt-4 rounded-md border px-4 py-3 text-sm ${
            state.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          <p>{state.message}</p>
          {state.ok && state.nextHref ? (
            <p className="mt-3">
              <Link
                href={state.nextHref as Route}
                className="inline-flex min-h-[44px] items-center font-semibold underline-offset-4 hover:underline"
              >
                Open organiser workspace →
              </Link>
            </p>
          ) : null}
        </div>
      ) : (
        <p
          id="organiser-form-boundary"
          role="note"
          className="mt-4 rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700"
        >
          {ORGANIZER_SELF_CREATE_HINT}
        </p>
      )}
    </div>
  );
}
