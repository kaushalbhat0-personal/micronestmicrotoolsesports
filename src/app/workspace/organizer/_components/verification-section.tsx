"use client";

import { useActionState, useCallback, useState } from "react";
import {
  DISCORD_VERIFICATION_CHANNEL_URL,
  hasDiscordVerificationChannel,
} from "@/config/community";
import {
  verificationUxLabel,
  type OrganizerVerificationStatusView,
} from "@/features/organizers/domain/verification";
import { Button } from "@/components/ui";
import { requestOrganizerVerificationAction } from "../actions";
import type { OrganizerWorkspaceActionState } from "../_lib/boundary";

const initial: OrganizerWorkspaceActionState = { ok: false, message: "" };

export function OrganiserVerificationSection({
  organizerId,
  status,
}: {
  organizerId: string;
  status: OrganizerVerificationStatusView | null;
}) {
  const [state, formAction, pending] = useActionState(
    requestOrganizerVerificationAction,
    initial,
  );
  const [copied, setCopied] = useState(false);

  const reference = status?.publicReference ?? null;
  const uxLabel = status ? verificationUxLabel(status.trustState) : "Unverified";

  const onCopy = useCallback(async () => {
    if (!reference) {
      return;
    }
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [reference]);

  return (
    <section
      aria-labelledby="organiser-verification-heading"
      className="mt-6 border border-white/10 bg-arena-900 p-4 sm:p-5"
    >
      <h3
        id="organiser-verification-heading"
        className="font-display text-sm font-extrabold tracking-wide text-white uppercase"
      >
        Request verification
      </h3>
      <p className="mt-2 text-sm text-slate-300">
        Verification is a manual FRAGIX review. Submitting a request does not guarantee a positive
        outcome and does not unlock tournament publishing.
      </p>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Status</dt>
          <dd className="mt-1 font-semibold text-white">{uxLabel}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Submitted
          </dt>
          <dd className="mt-1 text-slate-300">
            {status?.submittedAt ? new Date(status.submittedAt).toLocaleString() : "—"}
          </dd>
        </div>
        {status?.decidedAt ? (
          <div>
            <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Decided
            </dt>
            <dd className="mt-1 text-slate-300">
              {new Date(status.decidedAt).toLocaleString()}
            </dd>
          </div>
        ) : null}
        {status?.decisionReason ? (
          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Decision note
            </dt>
            <dd className="mt-1 text-slate-300">{status.decisionReason}</dd>
          </div>
        ) : null}
      </dl>

      {reference ? (
        <div className="mt-4 border border-white/10 bg-arena-950 p-3">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Verification reference
          </p>
          <p className="mt-1 font-mono text-sm break-all text-white">{reference}</p>
          <Button type="button" variant="secondary" className="mt-3" onClick={() => void onCopy()}>
            {copied ? "Copied" : "Copy reference"}
          </Button>
        </div>
      ) : null}

      <div className="mt-4 space-y-2 text-sm text-slate-300">
        <p className="font-medium text-slate-200">How to submit evidence</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Request verification here to generate your unique FRAGIX reference.</li>
          <li>Open the configured Discord verification channel.</li>
          <li>Post your reference with supporting evidence for manual review.</li>
        </ol>
      </div>

      {hasDiscordVerificationChannel() && DISCORD_VERIFICATION_CHANNEL_URL ? (
        <p className="mt-4">
          <a
            href={DISCORD_VERIFICATION_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center border border-white bg-white px-4 text-sm font-bold tracking-wide text-arena-950 uppercase hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Open Discord
          </a>
        </p>
      ) : (
        <p
          role="status"
          className="mt-4 border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100"
        >
          Discord verification channel configuration is required. The Open Discord button stays
          unavailable until a channel URL is configured for this environment.
        </p>
      )}

      {status?.canRequest ? (
        <form action={formAction} className="mt-5">
          <input type="hidden" name="organizer_id" value={organizerId} />
          <Button type="submit" variant="primary" disabled={pending}>
            {pending
              ? "Submitting…"
              : status.trustState === "not_submitted"
                ? "Request verification"
                : "Request verification again"}
          </Button>
        </form>
      ) : (
        <p className="mt-5 text-sm text-slate-400" role="status">
          {status?.trustState === "submitted" || status?.trustState === "under_review"
            ? "Your request is awaiting manual review. You cannot submit another pending request."
            : status?.trustState === "confirmed"
              ? "This organiser is verified. Publishing rights remain separately gated."
              : "Only the organiser owner or admin can request verification."}
        </p>
      )}

      {state.message ? (
        <p
          role={state.ok ? "status" : "alert"}
          className={
            state.ok
              ? "mt-3 border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100"
              : "mt-3 border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100"
          }
        >
          {state.message}
        </p>
      ) : null}
    </section>
  );
}
