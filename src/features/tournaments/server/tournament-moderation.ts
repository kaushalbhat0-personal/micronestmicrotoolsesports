// P27.2 moderated tournament publishing — session-scoped RPC wrappers.
// Authority lives in SECURITY DEFINER RPCs. Broad write kill switches stay OFF.

import type { SupabaseClient } from "@supabase/supabase-js";
import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import { ensureAppUser } from "@/features/player-profile/server/ensure-app-user";
import {
  parseCreateTournamentInput,
  parseUpdateTournamentInput,
} from "@/features/organizers/server/organizer-writer";
import type { CreateTournamentInput, UpdateTournamentInput } from "@/features/organizers/schemas/manage";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import {
  TOURNAMENT_MODERATED_PUBLISHING_ENABLED,
  TournamentModerationDisabledError,
  TournamentModerationForbiddenError,
  TournamentModerationOperationError,
  TournamentModerationValidationError,
  TournamentModerationVerificationRequiredError,
  isTournamentModerationDecision,
  latestReturnToDraftReason,
  type SubmittedTournamentQueueItem,
  type TournamentModerationDecision,
  type TournamentModerationDecisionRow,
} from "../domain/moderation";

export { latestReturnToDraftReason };
import { isOrganizerTournamentLifecycle } from "@/features/organizers/domain/permissions";
import {
  TOURNAMENT_SLUG_MAX_ALLOCATION_ATTEMPTS,
  tournamentSlugCandidate,
} from "../domain/slug";

type TournamentRow = Record<string, unknown>;

function isSlugAlreadyExistsError(message: string | undefined): boolean {
  return (message ?? "").toLowerCase().includes("slug already exists");
}

function assertPublishingEnabled(): void {
  if (!TOURNAMENT_MODERATED_PUBLISHING_ENABLED) {
    throw new TournamentModerationDisabledError();
  }
}

function mapRpcError(message: string | undefined): never {
  const lower = (message ?? "").toLowerCase();
  if (
    lower.includes("not authenticated") ||
    lower.includes("app user required") ||
    lower.includes("session required")
  ) {
    throw new TournamentModerationForbiddenError("Sign in required.");
  }
  if (lower.includes("organiser verification required") || lower.includes("verification required")) {
    throw new TournamentModerationVerificationRequiredError();
  }
  if (
    lower.includes("forbidden") ||
    lower.includes("cannot review own") ||
    lower.includes("not allowed")
  ) {
    throw new TournamentModerationForbiddenError();
  }
  if (lower.includes("duplicate submission")) {
    throw new TournamentModerationValidationError(
      "This tournament is already pending review. Refresh to see its status.",
    );
  }
  if (
    lower.includes("concurrent") ||
    lower.includes("stale") ||
    lower.includes("conflict")
  ) {
    throw new TournamentModerationOperationError(
      "Another change landed first. Refresh and retry.",
    );
  }
  if (lower.includes("not editable") || lower.includes("invalid transition")) {
    throw new TournamentModerationValidationError(
      "That action is not available for the tournament’s current status.",
    );
  }
  if (lower.includes("not published")) {
    throw new TournamentModerationValidationError(
      "Only published tournaments can be withdrawn.",
    );
  }
  if (lower.includes("slug already exists")) {
    throw new TournamentModerationValidationError(
      "That tournament slug is already taken. Choose another.",
    );
  }
  if (
    lower.includes("reason required") ||
    lower.includes("registration url") ||
    lower.includes("invalid") ||
    lower.includes("required")
  ) {
    throw new TournamentModerationValidationError(
      "Check the tournament details and try again.",
    );
  }
  if (lower.includes("tournament not found") || lower.includes("organizer not found")) {
    throw new TournamentModerationValidationError("Tournament not found.");
  }
  throw new TournamentModerationOperationError();
}

function moneyParts(input: CreateTournamentInput | UpdateTournamentInput["patch"]): {
  entryFeeMinor: number | null;
  prizePoolMinor: number | null;
  currency: string | null;
} {
  const entryFeeMinor = input.entryFee?.amountMinor ?? null;
  const prizePoolMinor = input.prizePool?.amountMinor ?? null;
  const currency =
    input.entryFee?.currency ?? input.prizePool?.currency ?? null;
  return { entryFeeMinor, prizePoolMinor, currency };
}

function eligibilityJson(
  eligibility: CreateTournamentInput["eligibility"] | UpdateTournamentInput["patch"]["eligibility"],
): Record<string, unknown> | null {
  if (eligibility === undefined) {
    return null;
  }
  return { ...eligibility };
}

function readTournamentId(row: TournamentRow): string {
  const id = row["id"];
  if (typeof id !== "string" || id.length === 0) {
    throw new TournamentModerationOperationError();
  }
  return id;
}

function readSlug(row: TournamentRow): string {
  const slug = row["slug"];
  if (typeof slug !== "string" || slug.length === 0) {
    throw new TournamentModerationOperationError();
  }
  return slug;
}

function mapQueueItem(row: TournamentRow): SubmittedTournamentQueueItem {
  const lifecycle = row["lifecycle"];
  if (!isOrganizerTournamentLifecycle(lifecycle)) {
    throw new TournamentModerationOperationError();
  }
  return {
    id: readTournamentId(row),
    slug: readSlug(row),
    title: typeof row["title"] === "string" ? row["title"] : "",
    organizerId: typeof row["organizer_id"] === "string" ? row["organizer_id"] : null,
    organizerName: typeof row["organizer_name"] === "string" ? row["organizer_name"] : "Unknown organiser",
    organizerSlug: typeof row["organizer_slug"] === "string" ? row["organizer_slug"] : null,
    lifecycle,
    gameKey: typeof row["game_key"] === "string" ? row["game_key"] : "bgmi",
    regionCode: typeof row["region_code"] === "string" ? row["region_code"] : "",
    format: typeof row["format"] === "string" ? row["format"] : "",
    timezone: typeof row["timezone"] === "string" ? row["timezone"] : "Asia/Kolkata",
    startsAt: typeof row["starts_at"] === "string" ? row["starts_at"] : "",
    endsAt: typeof row["ends_at"] === "string" ? row["ends_at"] : "",
    entryFeeMinor: typeof row["entry_fee_minor"] === "number" ? row["entry_fee_minor"] : null,
    prizePoolMinor: typeof row["prize_pool_minor"] === "number" ? row["prize_pool_minor"] : null,
    currency: typeof row["currency"] === "string" ? row["currency"] : null,
    description: typeof row["description"] === "string" ? row["description"] : null,
    contactInstructions:
      typeof row["contact_instructions"] === "string" ? row["contact_instructions"] : null,
    registrationUrl:
      typeof row["registration_url"] === "string" ? row["registration_url"] : null,
    submissionVersion:
      typeof row["submission_version"] === "number" ? row["submission_version"] : 0,
    updatedAt: typeof row["updated_at"] === "string" ? row["updated_at"] : "",
  };
}

function mapDecisionRow(row: TournamentRow): TournamentModerationDecisionRow {
  return {
    id: typeof row["id"] === "string" ? row["id"] : "",
    tournamentId: typeof row["tournament_id"] === "string" ? row["tournament_id"] : "",
    decision: typeof row["decision"] === "string" ? row["decision"] : "",
    fromLifecycle: typeof row["from_lifecycle"] === "string" ? row["from_lifecycle"] : "",
    toLifecycle: typeof row["to_lifecycle"] === "string" ? row["to_lifecycle"] : "",
    reason: typeof row["reason"] === "string" ? row["reason"] : "",
    createdAt: typeof row["created_at"] === "string" ? row["created_at"] : "",
    reviewerId: typeof row["reviewer_id"] === "string" ? row["reviewer_id"] : null,
  };
}

export async function createTournamentDraft(
  client: SupabaseClient,
  input: unknown,
): Promise<{ id: string; slug: string }> {
  assertPublishingEnabled();
  await ensureAppUser(client);
  const parsed = parseCreateTournamentInput(input);
  const money = moneyParts(parsed);
  const baseSlug = parsed.slug;

  // Preserve RPC contract (p_slug required). On uniqueness races, retry with
  // deterministic suffixes while the DB unique constraint remains the source of truth.
  for (let attempt = 1; attempt <= TOURNAMENT_SLUG_MAX_ALLOCATION_ATTEMPTS; attempt += 1) {
    const candidateSlug = tournamentSlugCandidate(baseSlug, attempt);
    const { data, error } = await client.rpc("create_tournament_draft", {
      p_organizer_id: parsed.organizerId,
      p_slug: candidateSlug,
      p_title: parsed.title,
      p_game_key: parsed.gameKey,
      p_region_code: parsed.regionCode,
      p_format: parsed.format,
      p_starts_at: parsed.startsAt,
      p_ends_at: parsed.endsAt,
      p_timezone: parsed.timezone,
      p_registration_url: parsed.registration.url,
      p_description: parsed.description ?? null,
      p_entry_fee_minor: money.entryFeeMinor,
      p_prize_pool_minor: money.prizePoolMinor,
      p_currency: money.currency,
      p_contact_instructions: parsed.registration.contactInstructions ?? null,
      p_registration_closes_at: parsed.registrationClosesAt ?? null,
      p_eligibility: eligibilityJson(parsed.eligibility),
    });

    if (!error) {
      const row = (Array.isArray(data) ? data[0] : data) as TournamentRow | null;
      if (row === null || row === undefined) {
        throw new TournamentModerationOperationError();
      }
      return { id: readTournamentId(row), slug: readSlug(row) };
    }

    if (isSlugAlreadyExistsError(error.message) && attempt < TOURNAMENT_SLUG_MAX_ALLOCATION_ATTEMPTS) {
      continue;
    }
    mapRpcError(error.message);
  }

  throw new TournamentModerationValidationError(
    "Could not allocate a unique tournament URL. Try a more distinctive title.",
  );
}

export async function updateTournamentDraft(
  client: SupabaseClient,
  input: unknown,
): Promise<{ id: string; lifecycle: string }> {
  assertPublishingEnabled();
  await ensureAppUser(client);
  const parsed = parseUpdateTournamentInput(input);
  const patch = parsed.patch;
  const money = moneyParts(patch);

  const { data, error } = await client.rpc("update_tournament_draft", {
    p_tournament_id: parsed.tournamentId,
    p_title: patch.title,
    p_region_code: patch.regionCode,
    p_format: patch.format,
    p_starts_at: patch.startsAt,
    p_ends_at: patch.endsAt,
    p_timezone: patch.timezone,
    p_registration_url: patch.registration.url,
    p_description: patch.description ?? null,
    p_entry_fee_minor: money.entryFeeMinor,
    p_prize_pool_minor: money.prizePoolMinor,
    p_currency: money.currency,
    p_contact_instructions: patch.registration.contactInstructions ?? null,
    p_registration_closes_at: patch.registrationClosesAt ?? null,
    p_eligibility: eligibilityJson(patch.eligibility),
  });

  if (error) {
    mapRpcError(error.message);
  }

  const row = (Array.isArray(data) ? data[0] : data) as TournamentRow | null;
  if (row === null || row === undefined) {
    throw new TournamentModerationOperationError();
  }
  return {
    id: readTournamentId(row),
    lifecycle: typeof row["lifecycle"] === "string" ? row["lifecycle"] : "draft",
  };
}

export async function submitTournamentForReview(
  client: SupabaseClient,
  tournamentId: string,
): Promise<{ id: string; lifecycle: string }> {
  assertPublishingEnabled();
  await ensureAppUser(client);
  if (!/^[0-9a-f-]{36}$/i.test(tournamentId)) {
    throw new TournamentModerationValidationError();
  }

  const { data, error } = await client.rpc("submit_tournament_for_review", {
    p_tournament_id: tournamentId,
  });
  if (error) {
    mapRpcError(error.message);
  }
  const row = (Array.isArray(data) ? data[0] : data) as TournamentRow | null;
  if (row === null || row === undefined) {
    throw new TournamentModerationOperationError();
  }
  return {
    id: readTournamentId(row),
    lifecycle: typeof row["lifecycle"] === "string" ? row["lifecycle"] : "submitted",
  };
}

export async function withdrawTournament(
  client: SupabaseClient,
  tournamentId: string,
  reason: string,
): Promise<{ id: string; lifecycle: string }> {
  assertPublishingEnabled();
  await ensureAppUser(client);
  if (!/^[0-9a-f-]{36}$/i.test(tournamentId)) {
    throw new TournamentModerationValidationError();
  }
  const trimmed = reason.trim();
  if (trimmed.length < 5 || trimmed.length > 500) {
    throw new TournamentModerationValidationError(
      "Provide a withdrawal reason between 5 and 500 characters.",
    );
  }

  const { data, error } = await client.rpc("withdraw_tournament", {
    p_tournament_id: tournamentId,
    p_reason: trimmed,
  });
  if (error) {
    mapRpcError(error.message);
  }
  const row = (Array.isArray(data) ? data[0] : data) as TournamentRow | null;
  if (row === null || row === undefined) {
    throw new TournamentModerationOperationError();
  }
  return {
    id: readTournamentId(row),
    lifecycle: typeof row["lifecycle"] === "string" ? row["lifecycle"] : "unpublished",
  };
}

export async function decideTournamentModeration(
  client: SupabaseClient,
  input: {
    tournamentId: string;
    decision: TournamentModerationDecision;
    reason: string;
  },
): Promise<{ id: string; lifecycle: string }> {
  assertPublishingEnabled();
  await requireSuperAdmin(client);

  if (!isTournamentModerationDecision(input.decision)) {
    throw new TournamentModerationValidationError("Invalid decision.");
  }
  const reason = input.reason.trim();
  if (reason.length < 5 || reason.length > 500) {
    throw new TournamentModerationValidationError(
      "Provide a decision reason between 5 and 500 characters.",
    );
  }
  if (!/^[0-9a-f-]{36}$/i.test(input.tournamentId)) {
    throw new TournamentModerationValidationError();
  }

  const { data, error } = await client.rpc("decide_tournament_moderation", {
    p_tournament_id: input.tournamentId,
    p_decision: input.decision,
    p_reason: reason,
  });
  if (error) {
    mapRpcError(error.message);
  }
  const row = (Array.isArray(data) ? data[0] : data) as TournamentRow | null;
  if (row === null || row === undefined) {
    throw new TournamentModerationOperationError();
  }
  return {
    id: readTournamentId(row),
    lifecycle: typeof row["lifecycle"] === "string" ? row["lifecycle"] : "",
  };
}

export async function listSubmittedTournamentsForModeration(
  client: SupabaseClient,
  limit = 50,
): Promise<SubmittedTournamentQueueItem[]> {
  assertPublishingEnabled();
  await requireSuperAdmin(client);

  const { data, error } = await client.rpc("list_submitted_tournaments_for_moderation", {
    p_limit: Math.min(Math.max(limit, 1), 100),
  });
  if (error) {
    mapRpcError(error.message);
  }
  const rows = (Array.isArray(data) ? data : data === null ? [] : [data]) as TournamentRow[];
  return rows.map(mapQueueItem);
}

export async function listTournamentModerationDecisions(
  client: SupabaseClient,
  tournamentId: string,
  limit = 20,
): Promise<TournamentModerationDecisionRow[]> {
  assertPublishingEnabled();
  await ensureAppUser(client).catch((error: unknown) => {
    if (error instanceof UnauthenticatedError) {
      throw error;
    }
    throw error;
  });
  if (!/^[0-9a-f-]{36}$/i.test(tournamentId)) {
    throw new TournamentModerationValidationError();
  }

  const { data, error } = await client.rpc("list_tournament_moderation_decisions", {
    p_tournament_id: tournamentId,
    p_limit: Math.min(Math.max(limit, 1), 100),
  });
  if (error) {
    mapRpcError(error.message);
  }
  const rows = (Array.isArray(data) ? data : data === null ? [] : [data]) as TournamentRow[];
  return rows.map(mapDecisionRow);
}
