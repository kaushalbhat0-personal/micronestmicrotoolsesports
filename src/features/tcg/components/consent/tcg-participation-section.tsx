"use client";

import { useActionState } from "react";
import { IdentityCard } from "../identity-card/identity-card";
import type { IdentityCardViewModel } from "../../domain/identity-card";
import type { TcgOwnerUiMode } from "../../domain/participation";
const panel =
  "rounded-[4px] border border-arena-line bg-arena-900 p-5 sm:p-6";
const heading =
  "font-display text-xl font-bold tracking-tight text-paper uppercase sm:text-2xl";
const muted = "text-sm text-slate-light";
const primaryBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-accent-600 px-4 py-2 text-sm font-semibold text-paper hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper disabled:opacity-50";
const secondaryBtn =
  "inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-arena-line bg-transparent px-4 py-2 text-sm font-semibold text-paper hover:bg-arena-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper disabled:opacity-50";
const statusOk = "text-sm text-success";
const statusErr = "text-sm text-danger";

export type TcgSettingsActionState = {
  ok: boolean;
  message: string;
};

const initialState: TcgSettingsActionState = { ok: false, message: "" };

function modeCopy(mode: TcgOwnerUiMode): { title: string; body: string } {
  switch (mode) {
    case "not_enabled":
      return {
        title: "Not enabled",
        body: "Turn on TCG participation to create your FRAGIX identity card.",
      };
    case "enabled_no_card":
      return {
        title: "Participation on",
        body: "Create your standard identity card to see a private preview.",
      };
    case "private_preview":
      return {
        title: "Private preview only",
        body: "Your card is ready for you. It stays private until player discovery is also enabled.",
      };
    case "public_ready":
      return {
        title: "Ready for public view",
        body: "TCG participation and player discovery are both on. Your identity card can appear publicly when the product surface is enabled.",
      };
    case "edition_unavailable":
      return {
        title: "Edition unavailable",
        body: "The standard identity edition is not available right now. Your participation setting is unchanged.",
      };
    case "card_inactive":
      return {
        title: "Card inactive",
        body: "Your identity card is not active. You can try creating it again while participation stays on.",
      };
  }
}

export function TcgParticipationSection({
  participates,
  isDiscoverable,
  mode,
  serialLabel,
  previewCard,
  setParticipationAction,
  ensureCardAction,
}: {
  participates: boolean;
  isDiscoverable: boolean;
  mode: TcgOwnerUiMode;
  serialLabel: string | null;
  previewCard: IdentityCardViewModel | null;
  setParticipationAction: (
    prev: TcgSettingsActionState,
    formData: FormData,
  ) => Promise<TcgSettingsActionState>;
  ensureCardAction: (
    prev: TcgSettingsActionState,
    formData: FormData,
  ) => Promise<TcgSettingsActionState>;
}) {
  const [partState, partAction, partPending] = useActionState(
    setParticipationAction,
    initialState,
  );
  const [cardState, cardAction, cardPending] = useActionState(
    ensureCardAction,
    initialState,
  );
  const copy = modeCopy(mode);

  return (
    <section aria-labelledby="tcg-participation-heading" className={panel}>
      <h2 id="tcg-participation-heading" className={heading}>
        FRAGIX identity card
      </h2>
      <p className={`mt-2 ${muted}`}>
        Create a collectible identity card for your FRAGIX profile. This is separate from player
        discovery in the directory.
      </p>
      <ul className={`mt-3 list-disc space-y-1 pl-5 ${muted}`}>
        <li>TCG participation and player discovery are two different permissions.</li>
        <li>A public identity card requires both permissions to be on.</li>
        <li>
          Turning participation off hides your public card and stops future public rendering. Copies
          already downloaded by others cannot be recalled.
        </li>
      </ul>

      <ul
        className="mt-5 grid gap-2 min-[420px]:grid-cols-2 lg:grid-cols-3"
        aria-label="Identity card permissions"
      >
        <li className="rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3 text-sm">
          <p className="text-[11px] tracking-wide text-slate-light uppercase">TCG participation</p>
          <p
            className={`mt-1 font-semibold ${participates ? "text-success" : "text-steel-100"}`}
          >
            {participates ? "On" : "Off"}
          </p>
        </li>
        <li className="rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3 text-sm">
          <p className="text-[11px] tracking-wide text-slate-light uppercase">Player discovery</p>
          <p
            className={`mt-1 font-semibold ${isDiscoverable ? "text-success" : "text-steel-100"}`}
          >
            {isDiscoverable ? "On" : "Off"}
          </p>
        </li>
        <li className="rounded-[4px] border border-arena-line bg-arena-800 px-3 py-3 text-sm">
          <p className="text-[11px] tracking-wide text-slate-light uppercase">Card status</p>
          <p className="mt-1 font-semibold text-steel-100">{copy.title}</p>
        </li>
      </ul>

      <p className={`mt-4 ${muted}`}>{copy.body}</p>
      {serialLabel ? (
        <p className={`mt-2 ${muted}`}>
          Card serial: <span className="font-mono text-steel-100">{serialLabel}</span>
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-3">
        <form action={partAction}>
          <input type="hidden" name="participates" value="true" />
          <button
            type="submit"
            disabled={partPending || participates}
            className={primaryBtn}
          >
            Enable TCG participation
          </button>
        </form>
        <form action={partAction}>
          <input type="hidden" name="participates" value="false" />
          <button
            type="submit"
            disabled={partPending || !participates}
            className={secondaryBtn}
          >
            Withdraw participation
          </button>
        </form>
        {participates ? (
          <form action={cardAction}>
            <button type="submit" disabled={cardPending} className={secondaryBtn}>
              {previewCard ? "Refresh identity card" : "Create identity card"}
            </button>
          </form>
        ) : null}
      </div>

      {partState.message.length > 0 ? (
        <p
          role={partState.ok ? "status" : "alert"}
          className={`mt-4 ${partState.ok ? statusOk : statusErr}`}
        >
          {partState.message}
        </p>
      ) : null}
      {cardState.message.length > 0 ? (
        <p
          role={cardState.ok ? "status" : "alert"}
          className={`mt-2 ${cardState.ok ? statusOk : statusErr}`}
        >
          {cardState.message}
        </p>
      ) : null}

      {previewCard ? (
        <div className="mt-6 overflow-x-auto">
          <p className={`mb-3 ${muted}`}>Private preview — not an export or share action.</p>
          <div className="origin-top-left scale-[0.42] sm:scale-50">
            <IdentityCard card={previewCard} showMockCaption={false} />
          </div>
        </div>
      ) : null}
    </section>
  );
}
