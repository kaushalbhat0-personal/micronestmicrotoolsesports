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
      className="mt-6 rounded-md border border-slate-200 bg-white p-4 sm:p-5"
    >
      <h3
        id="organiser-verification-heading"
        className="text-sm font-semibold tracking-wide text-slate-900 uppercase"
      >
        Request verification
      </h3>
      <p className="mt-2 text-sm text-slate-600">
        Verification is a manual FRAGIX review. Submitting a request does not guarantee a positive
        outcome and does not unlock tournament publishing.
      </p>

      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Status</dt>
          <dd className="mt-1 font-semibold text-slate-900">{uxLabel}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Submitted
          </dt>
          <dd className="mt-1 text-slate-700">
            {status?.submittedAt ? new Date(status.submittedAt).toLocaleString() : "—"}
          </dd>
        </div>
        {status?.decidedAt ? (
          <div>
            <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Decided
            </dt>
            <dd className="mt-1 text-slate-700">
              {new Date(status.decidedAt).toLocaleString()}
            </dd>
          </div>
        ) : null}
        {status?.decisionReason ? (
          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Decision note
            </dt>
            <dd className="mt-1 text-slate-700">{status.decisionReason}</dd>
          </div>
        ) : null}
      </dl>

      {reference ? (
        <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Verification reference
          </p>
          <p className="mt-1 font-mono text-sm break-all text-slate-900">{reference}</p>
          <button
            type="button"
            onClick={() => void onCopy()}
            className="mt-3 inline-flex min-h-[44px] items-center border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            {copied ? "Copied" : "Copy reference"}
          </button>
        </div>
      ) : null}

      <div className="mt-4 space-y-2 text-sm text-slate-600">
        <p className="font-medium text-slate-800">How to submit evidence</p>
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
            className="inline-flex min-h-[44px] items-center border border-slate-900 bg-slate-900 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Open Discord
          </a>
        </p>
      ) : (
        <p
          role="status"
          className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950"
        >
          Discord verification channel configuration is required. The Open Discord button stays
          unavailable until a channel URL is configured for this environment.
        </p>
      )}

      {status?.canRequest ? (
        <form action={formAction} className="mt-5">
          <input type="hidden" name="organizer_id" value={organizerId} />
          <button
            type="submit"
            disabled={pending}
            className="inline-flex min-h-[44px] items-center bg-accent-600 px-4 text-sm font-bold tracking-wide text-white uppercase hover:bg-accent-700 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
          >
            {pending
              ? "Submitting…"
              : status.trustState === "not_submitted"
                ? "Request verification"
                : "Request verification again"}
          </button>
        </form>
      ) : (
        <p className="mt-5 text-sm text-slate-600" role="status">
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
              ? "mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-950"
              : "mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950"
          }
        >
          {state.message}
        </p>
      ) : null}
    </section>
  );
}
