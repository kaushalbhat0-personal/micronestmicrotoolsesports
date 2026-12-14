"use client";

import Link from "next/link";
import type { Route } from "next";
import { useMemo, useState, useActionState } from "react";
import type { HistoricalAdminRow } from "@/features/collectibles/server/card-query";
import {
  actionApplyHistoricalImport,
  actionCreateAndAckDuplicate,
  actionCreateHistoricalPlayer,
  actionEnsureCommunitySubject,
  actionPreviewHistoricalImport,
  actionSearchDuplicates,
  actionSetHistoricalStatus,
  actionSetPermissionStatus,
  actionUploadPermissionEvidence,
  actionUpsertPermission,
  type CollectiblesActionState,
} from "../actions";

const initial: CollectiblesActionState = { ok: false, message: "" };

const fieldClass =
  "mt-1 w-full border border-white/20 bg-arena-950 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const labelClass = "block text-[11px] font-bold tracking-[0.14em] text-slate-400 uppercase";
const btnClass =
  "inline-flex min-h-[44px] items-center justify-center border border-white/20 bg-white/5 px-4 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-50";

function Feedback({ state }: { state: CollectiblesActionState }) {
  if (!state.message) return null;
  return (
    <p
      role="status"
      className={
        state.ok ? "mt-3 text-sm text-emerald-300" : "mt-3 text-sm text-rose-300"
      }
    >
      {state.message}
      {state.reviewId ? (
        <span className="mt-1 block font-mono text-xs text-slate-300">
          reviewId: {state.reviewId}
        </span>
      ) : null}
      {state.subjectId ? (
        <span className="mt-1 block font-mono text-xs text-slate-300">
          subjectId: {state.subjectId}
        </span>
      ) : null}
      {state.permissionId ? (
        <span className="mt-1 block font-mono text-xs text-slate-300">
          permissionId: {state.permissionId}
        </span>
      ) : null}
    </p>
  );
}

export function HistoricalQueue({ rows }: { rows: HistoricalAdminRow[] }) {
  const [statusState, statusAction, statusPending] = useActionState(
    actionSetHistoricalStatus,
    initial,
  );
  const [q, setQ] = useState("");
  const [game, setGame] = useState("all");
  const [era, setEra] = useState("all");
  const [rarity, setRarity] = useState("all");
  const [review, setReview] = useState("all");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((row) => {
      if (game !== "all" && (row.primaryGameKey ?? "") !== game) return false;
      if (era !== "all" && (row.eraLabel ?? "") !== era) return false;
      if (rarity !== "all" && (row.proposedRarityTier ?? "") !== rarity) {
        return false;
      }
      if (review === "draft" && row.status !== "draft") return false;
      if (review === "unverified" && row.verificationState !== "imported_unverified") {
        return false;
      }
      if (review === "dup" && row.openDuplicateReviews < 1) return false;
      if (!needle) return true;
      return (
        row.displayName.toLowerCase().includes(needle) ||
        (row.realName ?? "").toLowerCase().includes(needle) ||
        row.slug.toLowerCase().includes(needle)
      );
    });
  }, [rows, q, game, era, rarity, review]);

  const games = [...new Set(rows.map((r) => r.primaryGameKey).filter(Boolean))] as string[];
  const eras = [...new Set(rows.map((r) => r.eraLabel).filter(Boolean))] as string[];
  const rarities = [
    ...new Set(rows.map((r) => r.proposedRarityTier).filter(Boolean)),
  ] as string[];

  if (rows.length === 0) {
    return (
      <p className="text-sm text-slate-400">No historical players yet.</p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="block text-xs text-slate-400">
          Search IGN / real name
          <input
            className={fieldClass}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search…"
          />
        </label>
        <label className="block text-xs text-slate-400">
          Game
          <select className={fieldClass} value={game} onChange={(e) => setGame(e.target.value)}>
            <option value="all">All</option>
            {games.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs text-slate-400">
          Era
          <select className={fieldClass} value={era} onChange={(e) => setEra(e.target.value)}>
            <option value="all">All</option>
            {eras.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs text-slate-400">
          Rarity
          <select
            className={fieldClass}
            value={rarity}
            onChange={(e) => setRarity(e.target.value)}
          >
            <option value="all">All</option>
            {rarities.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs text-slate-400">
          Review
          <select
            className={fieldClass}
            value={review}
            onChange={(e) => setReview(e.target.value)}
          >
            <option value="all">All</option>
            <option value="draft">Draft lifecycle</option>
            <option value="unverified">Imported unverified</option>
            <option value="dup">Open duplicate review</option>
          </select>
        </label>
      </div>
      <p className="text-xs text-slate-500">
        Showing {filtered.length} of {rows.length}. Card preview:{" "}
        <Link
          href={"/workspace/admin/collectibles/preview" as Route}
          className="text-accent-400 underline"
        >
          open all 65 drafts
        </Link>
        .
      </p>
      <div className="overflow-x-auto border border-white/10">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-arena-900 text-[11px] tracking-[0.14em] text-slate-400 uppercase">
            <tr>
              <th scope="col" className="px-3 py-3 font-bold">
                IGN
              </th>
              <th scope="col" className="px-3 py-3 font-bold">
                Draft / verify
              </th>
              <th scope="col" className="px-3 py-3 font-bold">
                Era / rarity
              </th>
              <th scope="col" className="px-3 py-3 font-bold">
                Claims / likeness / dup
              </th>
              <th scope="col" className="px-3 py-3 font-bold">
                Preview
              </th>
              <th scope="col" className="px-3 py-3 font-bold">
                Advance
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.historicalPlayerId} className="border-t border-white/10">
                <td className="px-3 py-3 text-slate-200">
                  <div>{row.displayName}</div>
                  <div className="font-mono text-xs text-slate-500">{row.slug}</div>
                </td>
                <td className="px-3 py-3 text-slate-300">
                  <div>{row.status}</div>
                  <div className="text-xs text-slate-500">{row.verificationState}</div>
                </td>
                <td className="px-3 py-3 text-slate-300">
                  <div>{row.eraLabel ?? "—"}</div>
                  <div className="text-xs text-slate-500">
                    {row.proposedRarityTier ?? "—"}
                  </div>
                </td>
                <td className="px-3 py-3 text-xs text-slate-400">
                  claims {row.unverifiedClaimCount}/{row.claimCount} unverified
                  <br />
                  likeness approved {row.likenessApprovedCount}
                  <br />
                  open dups {row.openDuplicateReviews}
                </td>
                <td className="px-3 py-3">
                  <Link
                    href={
                      `/workspace/admin/collectibles/preview/${encodeURIComponent(row.slug)}` as Route
                    }
                    className="text-accent-400 underline"
                  >
                    Card
                  </Link>
                </td>
                <td className="px-3 py-3">
                  <form action={statusAction} className="flex flex-wrap gap-2">
                    <input
                      type="hidden"
                      name="historicalPlayerId"
                      value={row.historicalPlayerId}
                    />
                    <label className="sr-only" htmlFor={`status-${row.historicalPlayerId}`}>
                      Next status for {row.displayName}
                    </label>
                    <select
                      id={`status-${row.historicalPlayerId}`}
                      name="status"
                      className="border border-white/20 bg-arena-950 px-2 py-1 text-xs text-white"
                      defaultValue=""
                      required
                    >
                      <option value="" disabled>
                        Select…
                      </option>
                      <option value="under_review">under_review</option>
                      <option value="approved">approved</option>
                      <option value="published">published</option>
                      <option value="retired">retired</option>
                      <option value="draft">draft</option>
                    </select>
                    <button type="submit" className={btnClass} disabled={statusPending}>
                      Set
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Feedback state={statusState} />
    </div>
  );
}

export function CreateHistoricalPanel() {
  const [searchState, searchAction, searchPending] = useActionState(
    actionSearchDuplicates,
    initial,
  );
  const [createState, createAction, createPending] = useActionState(
    actionCreateHistoricalPlayer,
    initial,
  );
  const [dupState, dupAction, dupPending] = useActionState(
    actionCreateAndAckDuplicate,
    initial,
  );

  return (
    <div className="space-y-6 border border-white/10 p-5">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        Create historical draft
      </h2>
      <form action={searchAction} className="space-y-3">
        <div>
          <label className={labelClass} htmlFor="dup-displayName">
            Check duplicates
          </label>
          <input
            id="dup-displayName"
            name="displayName"
            required
            maxLength={80}
            className={fieldClass}
            placeholder="Display name"
          />
        </div>
        <button type="submit" className={btnClass} disabled={searchPending}>
          Search duplicates
        </button>
        <Feedback state={searchState} />
        {searchState.duplicates && searchState.duplicates.length > 0 ? (
          <ul className="space-y-2 text-sm text-slate-300">
            {searchState.duplicates.map((d) => (
              <li key={d.historicalPlayerId} className="border border-white/10 p-3">
                <p>
                  {d.displayName} · {d.status}
                </p>
                <p className="font-mono text-xs text-slate-500">
                  {d.historicalPlayerId}
                </p>
                <form action={dupAction} className="mt-2 flex flex-wrap gap-2">
                  <input
                    type="hidden"
                    name="existingHistoricalPlayerId"
                    value={d.historicalPlayerId}
                  />
                  <input
                    type="hidden"
                    name="proposedDisplayName"
                    value={d.displayName}
                  />
                  <button type="submit" className={btnClass} disabled={dupPending}>
                    Acknowledge distinct
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : null}
        <Feedback state={dupState} />
      </form>

      <form action={createAction} className="space-y-3 border-t border-white/10 pt-4">
        <div>
          <label className={labelClass} htmlFor="hp-displayName">
            Display name
          </label>
          <input
            id="hp-displayName"
            name="displayName"
            required
            maxLength={80}
            className={fieldClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="hp-slug">
            Slug
          </label>
          <input
            id="hp-slug"
            name="slug"
            required
            pattern="^[a-z0-9]+(-[a-z0-9]+)*$"
            minLength={3}
            maxLength={64}
            className={fieldClass}
            placeholder="legendary-player"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="hp-bio">
            Short bio (optional)
          </label>
          <textarea
            id="hp-bio"
            name="shortBio"
            maxLength={500}
            rows={3}
            className={fieldClass}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="hp-game">
            Primary game key (optional)
          </label>
          <input
            id="hp-game"
            name="primaryGameKey"
            maxLength={24}
            className={fieldClass}
            placeholder="bgmi"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="hp-ack">
            Acknowledge duplicate review id (if required)
          </label>
          <input
            id="hp-ack"
            name="acknowledgeDuplicateReviewId"
            className={fieldClass}
            placeholder="uuid"
            defaultValue={dupState.reviewId ?? ""}
          />
        </div>
        <button type="submit" className={btnClass} disabled={createPending}>
          Create draft
        </button>
        <Feedback state={createState} />
      </form>
    </div>
  );
}

export function PermissionsPanel() {
  const [upsertState, upsertAction, upsertPending] = useActionState(
    actionUpsertPermission,
    initial,
  );
  const [statusState, statusAction, statusPending] = useActionState(
    actionSetPermissionStatus,
    initial,
  );
  const [uploadState, uploadAction, uploadPending] = useActionState(
    actionUploadPermissionEvidence,
    initial,
  );

  const subjectId = upsertState.subjectId ?? "";
  const permissionId = upsertState.permissionId ?? "";

  return (
    <div className="space-y-6 border border-white/10 p-5">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        Likeness permissions
      </h2>
      <p className="text-sm text-slate-400">
        Private records only. Evidence never appears on public surfaces.
      </p>
      <form action={upsertAction} className="space-y-3">
        <div>
          <label className={labelClass} htmlFor="perm-subject">
            Subject id
          </label>
          <input
            id="perm-subject"
            name="subjectId"
            required
            className={fieldClass}
            placeholder="uuid"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="perm-scope">
            Scope
          </label>
          <select id="perm-scope" name="scope" required className={fieldClass} defaultValue="name">
            <option value="name">name</option>
            <option value="likeness">likeness</option>
            <option value="artwork">artwork</option>
            <option value="tribute_publication">tribute_publication</option>
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="perm-channels">
            Permitted channels (comma-separated)
          </label>
          <input
            id="perm-channels"
            name="permittedChannels"
            className={fieldClass}
            placeholder="in_app,public_detail"
            defaultValue="in_app"
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="perm-expires">
            Expires at (optional)
          </label>
          <input
            id="perm-expires"
            name="expiresAt"
            type="datetime-local"
            className={fieldClass}
          />
        </div>
        <button type="submit" className={btnClass} disabled={upsertPending}>
          Save permission draft
        </button>
        <Feedback state={upsertState} />
      </form>

      <form action={statusAction} className="space-y-3 border-t border-white/10 pt-4">
        <div>
          <label className={labelClass} htmlFor="perm-id">
            Permission id
          </label>
          <input
            id="perm-id"
            name="permissionId"
            required
            className={fieldClass}
            defaultValue={permissionId}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="perm-status">
            Status
          </label>
          <select
            id="perm-status"
            name="status"
            required
            className={fieldClass}
            defaultValue="approved"
          >
            <option value="draft">draft</option>
            <option value="approved">approved</option>
            <option value="expired">expired</option>
            <option value="revoked">revoked</option>
            <option value="denied">denied</option>
          </select>
        </div>
        <div>
          <label className={labelClass} htmlFor="perm-notes">
            Decision notes (private)
          </label>
          <textarea
            id="perm-notes"
            name="decisionNotes"
            maxLength={2000}
            rows={2}
            className={fieldClass}
          />
        </div>
        <button type="submit" className={btnClass} disabled={statusPending}>
          Update permission status
        </button>
        <Feedback state={statusState} />
      </form>

      <form
        action={uploadAction}
        encType="multipart/form-data"
        className="space-y-3 border-t border-white/10 pt-4"
      >
        <div>
          <label className={labelClass} htmlFor="ev-subject">
            Subject id
          </label>
          <input
            id="ev-subject"
            name="subjectId"
            required
            className={fieldClass}
            defaultValue={subjectId}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="ev-perm">
            Permission id
          </label>
          <input
            id="ev-perm"
            name="permissionId"
            required
            className={fieldClass}
            defaultValue={permissionId}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="ev-file">
            Evidence file (private)
          </label>
          <input
            id="ev-file"
            name="file"
            type="file"
            required
            accept="image/png,image/jpeg,image/webp,application/pdf"
            className="mt-1 block w-full text-sm text-slate-300"
          />
        </div>
        <button type="submit" className={btnClass} disabled={uploadPending}>
          Upload & register evidence
        </button>
        <Feedback state={uploadState} />
      </form>
    </div>
  );
}

export function HistoricalImportPanel({
  meta,
}: {
  meta: {
    filename: string;
    sha256: string;
    dataRowCount: number;
    validRowCount: number;
    invalidRowCount: number;
    duplicatePlayerIds: string[];
    duplicateNormalizedIgns: Array<{ ign: string; playerIds: string[] }>;
    rarityValues: string[];
    headersMatch: boolean;
  };
}) {
  const [previewState, previewAction, previewPending] = useActionState(
    actionPreviewHistoricalImport,
    initial,
  );
  const [applyState, applyAction, applyPending] = useActionState(
    actionApplyHistoricalImport,
    initial,
  );
  const summary = applyState.importSummary ?? previewState.importSummary;

  return (
    <div className="space-y-4 border border-white/10 p-5">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        Historical dataset import
      </h2>
      <p className="text-sm text-slate-400">
        Bundled CSV preview and controlled apply. Creates draft historical players only —
        no publication, likeness approval, or public gallery.
      </p>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className={labelClass}>Source</dt>
          <dd className="mt-1 font-mono text-xs text-slate-300">{meta.filename}</dd>
        </div>
        <div>
          <dt className={labelClass}>SHA-256</dt>
          <dd className="mt-1 break-all font-mono text-xs text-slate-300">
            {meta.sha256}
          </dd>
        </div>
        <div>
          <dt className={labelClass}>Rows</dt>
          <dd className="mt-1 text-slate-200">
            {meta.dataRowCount} ({meta.validRowCount} valid / {meta.invalidRowCount}{" "}
            invalid)
          </dd>
        </div>
        <div>
          <dt className={labelClass}>Headers</dt>
          <dd className="mt-1 text-slate-200">
            {meta.headersMatch ? "Match expected schema" : "Mismatch — block apply"}
          </dd>
        </div>
        <div>
          <dt className={labelClass}>Duplicate player IDs</dt>
          <dd className="mt-1 text-slate-200">
            {meta.duplicatePlayerIds.length === 0
              ? "None"
              : meta.duplicatePlayerIds.join(", ")}
          </dd>
        </div>
        <div>
          <dt className={labelClass}>Colliding normalized IGNs</dt>
          <dd className="mt-1 text-slate-200">
            {meta.duplicateNormalizedIgns.length === 0
              ? "None"
              : meta.duplicateNormalizedIgns
                  .map((d) => `${d.ign} (${d.playerIds.join("/")})`)
                  .join("; ")}
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className={labelClass}>Proposed rarity labels (editorial only)</dt>
          <dd className="mt-1 text-slate-300">{meta.rarityValues.join(", ") || "—"}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2">
        <form action={previewAction}>
          <button type="submit" className={btnClass} disabled={previewPending}>
            Dry-run preview
          </button>
        </form>
        <form action={applyAction}>
          <button
            type="submit"
            className={btnClass}
            disabled={applyPending || !meta.headersMatch}
          >
            Apply as drafts
          </button>
        </form>
      </div>
      <Feedback state={previewState} />
      <Feedback state={applyState} />
      {summary ? (
        <p className="text-xs text-slate-500">
          Last run: created={summary.createdPlayers} reused={summary.reusedPlayers}{" "}
          dupWarn={summary.duplicateWarnings} dryRun={String(summary.dryRun)} batch=
          {summary.batchId ?? "—"}
        </p>
      ) : null}
    </div>
  );
}

export function CommunitySubjectPanel() {
  const [state, action, pending] = useActionState(
    actionEnsureCommunitySubject,
    initial,
  );

  return (
    <div className="border border-white/10 p-5">
      <h2 className="font-display text-lg font-extrabold tracking-tight uppercase">
        Ensure community subject
      </h2>
      <p className="mt-2 text-sm text-slate-400">
        Links an existing FRAGIX user. Does not change discoverability or TCG consent.
      </p>
      <form action={action} className="mt-4 space-y-3">
        <div>
          <label className={labelClass} htmlFor="cs-user">
            User id
          </label>
          <input id="cs-user" name="userId" required className={fieldClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="cs-slug">
            Slug (optional)
          </label>
          <input
            id="cs-slug"
            name="slug"
            pattern="^[a-z0-9]+(-[a-z0-9]+)*$"
            minLength={3}
            maxLength={64}
            className={fieldClass}
          />
        </div>
        <button type="submit" className={btnClass} disabled={pending}>
          Ensure subject
        </button>
        <Feedback state={state} />
      </form>
    </div>
  );
}
