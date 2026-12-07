"use client";

import { useActionState, useState, useTransition } from "react";
import { EvidenceImagePreview } from "@/components/shared/evidence-image-preview";
import { Button } from "@/components/ui/button";
import type {
  BgmiOwnershipEvidenceSummary,
  BgmiOwnershipReviewQueueItem,
} from "@/features/player-profile/domain/bgmi-ownership";
import {
  approveBgmiOwnershipAction,
  mintReviewerEvidencePreviewAction,
  rejectBgmiOwnershipAction,
  type ReviewActionState,
} from "../actions";

const initial: ReviewActionState = { ok: false, message: "" };

export function ReviewCaseCard({
  item,
  evidence,
}: {
  item: BgmiOwnershipReviewQueueItem;
  evidence: BgmiOwnershipEvidenceSummary[];
}) {
  const [approveState, approveAction, approvePending] = useActionState(
    approveBgmiOwnershipAction,
    initial,
  );
  const [rejectState, rejectAction, rejectPending] = useActionState(
    rejectBgmiOwnershipAction,
    initial,
  );
  const message = approveState.message || rejectState.message;
  const ok = approveState.message ? approveState.ok : rejectState.ok;

  return (
    <article
      className="rounded-none border border-white/10 bg-arena-900 p-5 text-white"
      aria-labelledby={`case-${item.case_id}`}
    >
      <h2 id={`case-${item.case_id}`} className="font-display text-lg font-extrabold tracking-tight uppercase">
        @{item.handle} · {item.display_name}
      </h2>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">Case</dt>
          <dd className="font-mono text-xs break-all text-slate-300">{item.case_id}</dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">Submitted</dt>
          <dd className="text-slate-200">
            {item.submitted_at ? new Date(item.submitted_at).toLocaleString() : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">IGN</dt>
          <dd className="text-slate-200">{item.ign ?? "—"}</dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">
            Claimed BGMI Player ID
          </dt>
          <dd className="font-mono tracking-wide text-slate-200">{item.claimed_game_user_id}</dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">Evidence</dt>
          <dd className="text-slate-200">{item.evidence_count}</dd>
        </div>
        <div>
          <dt className="text-[11px] tracking-[0.14em] text-slate-400 uppercase">State</dt>
          <dd className="text-slate-200">
            {item.status}
            {item.identity_mismatch ? " · ID mismatch warning" : ""}
          </dd>
        </div>
      </dl>

      <ul className="mt-4 space-y-2">
        {evidence.map((ev) => (
          <li
            key={ev.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-white/10 px-3 py-2 text-sm text-slate-200"
          >
            <span>
              Image {ev.sort_order}: {ev.content_type.replace("image/", "").toUpperCase()} ·{" "}
              {ev.width}×{ev.height}
            </span>
            <ReviewerPreviewButton caseId={item.case_id} evidenceId={ev.id} />
          </li>
        ))}
      </ul>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <form
          action={approveAction}
          className="space-y-3 rounded-none border border-success/30 bg-arena-950/60 p-3"
        >
          <input type="hidden" name="case_id" value={item.case_id} />
          <h3 className="text-sm font-semibold text-success">Approve</h3>
          <label className="block text-sm text-slate-300">
            Internal reason
            <textarea
              name="internal_reason"
              required
              minLength={5}
              maxLength={500}
              rows={3}
              className="mt-1 min-h-[88px] w-full rounded-none border border-white/15 bg-arena-950 px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            />
          </label>
          <Button
            type="submit"
            disabled={approvePending || item.identity_mismatch}
            className="min-h-[44px] rounded-none bg-accent-600 text-white hover:bg-accent-700"
          >
            {approvePending ? "Approving…" : "Approve"}
          </Button>
        </form>

        <form
          action={rejectAction}
          className="space-y-3 rounded-none border border-white/15 bg-arena-950/60 p-3"
        >
          <input type="hidden" name="case_id" value={item.case_id} />
          <h3 className="text-sm font-semibold text-white">Reject</h3>
          <label className="block text-sm text-slate-300">
            Internal reason
            <textarea
              name="internal_reason"
              required
              minLength={5}
              maxLength={500}
              rows={2}
              className="mt-1 min-h-[72px] w-full rounded-none border border-white/15 bg-arena-950 px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            />
          </label>
          <label className="block text-sm text-slate-300">
            Player-facing message
            <textarea
              name="player_facing_message"
              required
              minLength={5}
              maxLength={280}
              rows={2}
              className="mt-1 min-h-[72px] w-full rounded-none border border-white/15 bg-arena-950 px-3 py-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            />
          </label>
          <Button
            type="submit"
            variant="secondary"
            disabled={rejectPending}
            className="min-h-[44px] rounded-none border-white/25 bg-transparent text-white hover:bg-white/10"
          >
            {rejectPending ? "Rejecting…" : "Reject"}
          </Button>
        </form>
      </div>

      {message ? (
        <p
          role={ok ? "status" : "alert"}
          className={`mt-3 text-sm ${ok ? "text-success" : "text-accent-300"}`}
        >
          {message}
        </p>
      ) : null}
    </article>
  );
}

function ReviewerPreviewButton({
  caseId,
  evidenceId,
}: {
  caseId: string;
  evidenceId: string;
}) {
  const [pending, startTransition] = useTransition();
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant="secondary"
        disabled={pending}
        className="min-h-[44px] rounded-none border-white/25 bg-transparent text-white hover:bg-white/10"
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await mintReviewerEvidencePreviewAction(caseId, evidenceId);
            if (!result.ok) {
              setError(result.message);
              setUrl(null);
              return;
            }
            setUrl(result.url);
          });
        }}
      >
        {pending ? "Opening…" : "Inspect (60s)"}
      </Button>
      {url ? (
        <EvidenceImagePreview
          src={url}
          alt="Submitted BGMI ownership evidence"
          openLabel="Open full-size signed preview"
        />
      ) : null}
      {error ? (
        <p role="alert" className="text-xs text-accent-300">
          {error}
        </p>
      ) : null}
    </div>
  );
}
