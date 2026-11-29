// Organiser verification server operations (Discord evidence + Control Center).
// Session-scoped client only. Authority enforced in DEFINER RPCs + app gates.

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ForbiddenSuperAdminError,
  requireSuperAdmin,
} from "@/lib/auth/require-super-admin";
import { resolveOrganizerContext } from "./organizer-context";
import {
  ORGANIZER_VERIFICATION_ENABLED,
  OrganizerVerificationDisabledError,
  OrganizerVerificationDuplicateError,
  OrganizerVerificationForbiddenError,
  OrganizerVerificationOperationError,
  OrganizerVerificationValidationError,
  assertKnownTrustState,
  canRequestVerification,
  isVerificationCaseStatus,
  isVerificationDecision,
  type OrganizerVerificationDecisionRow,
  type OrganizerVerificationQueueItem,
  type OrganizerVerificationStatusView,
  type VerificationDecision,
} from "../domain/verification";
import {
  decideOrganizerVerificationSchema,
  requestOrganizerVerificationSchema,
} from "../schemas/verification";

function mapRpcError(message: string | undefined): never {
  const lower = (message ?? "").toLowerCase();
  if (lower.includes("not authenticated") || lower.includes("app user required")) {
    throw new OrganizerVerificationForbiddenError();
  }
  if (lower.includes("forbidden")) {
    throw new OrganizerVerificationForbiddenError();
  }
  if (lower.includes("duplicate pending")) {
    throw new OrganizerVerificationDuplicateError();
  }
  if (lower.includes("stale verification case") || lower.includes("not the active confirmed")) {
    throw new OrganizerVerificationValidationError(
      "That verification case is no longer the active confirmed verification.",
    );
  }
  if (lower.includes("concurrent decision conflict")) {
    throw new OrganizerVerificationOperationError(
      "Another reviewer already decided this case. Refresh and retry.",
    );
  }
  if (lower.includes("reason required") || lower.includes("invalid")) {
    throw new OrganizerVerificationValidationError(message);
  }
  if (lower.includes("cannot review own")) {
    throw new OrganizerVerificationForbiddenError();
  }
  throw new OrganizerVerificationOperationError();
}

export async function getOrganizerVerificationStatus(
  client: SupabaseClient,
  organizerId: string,
): Promise<OrganizerVerificationStatusView> {
  if (!ORGANIZER_VERIFICATION_ENABLED) {
    throw new OrganizerVerificationDisabledError();
  }
  const parsed = requestOrganizerVerificationSchema.safeParse({ organizerId });
  if (!parsed.success) {
    throw new OrganizerVerificationValidationError();
  }

  const { data, error } = await client.rpc("get_organizer_verification_status", {
    p_organizer_id: parsed.data.organizerId,
  });
  if (error) {
    mapRpcError(error.message);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (row === null || row === undefined || typeof row !== "object") {
    throw new OrganizerVerificationOperationError();
  }
  const record = row as Record<string, unknown>;
  const trustState = assertKnownTrustState(record.trust_state);
  const caseStatusRaw = record.case_status;
  const caseStatus =
    caseStatusRaw === null || caseStatusRaw === undefined
      ? null
      : isVerificationCaseStatus(caseStatusRaw)
        ? caseStatusRaw
        : null;

  return {
    organizerId: String(record.organizer_id),
    trustState,
    caseId: typeof record.case_id === "string" ? record.case_id : null,
    publicReference:
      typeof record.public_reference === "string" ? record.public_reference : null,
    caseStatus,
    submittedAt: typeof record.submitted_at === "string" ? record.submitted_at : null,
    decidedAt: typeof record.decided_at === "string" ? record.decided_at : null,
    decisionReason:
      typeof record.decision_reason === "string" ? record.decision_reason : null,
    canRequest: Boolean(record.can_request),
  };
}

export async function requestOrganizerVerification(
  client: SupabaseClient,
  organizerId: string,
): Promise<{ caseId: string; publicReference: string; status: string }> {
  if (!ORGANIZER_VERIFICATION_ENABLED) {
    throw new OrganizerVerificationDisabledError();
  }
  const parsed = requestOrganizerVerificationSchema.safeParse({ organizerId });
  if (!parsed.success) {
    throw new OrganizerVerificationValidationError();
  }

  const ctx = await resolveOrganizerContext(client, parsed.data.organizerId);
  if (ctx === null || !canRequestVerification(ctx.role)) {
    throw new OrganizerVerificationForbiddenError();
  }

  const { data, error } = await client.rpc("request_organizer_verification", {
    p_organizer_id: parsed.data.organizerId,
  });
  if (error) {
    mapRpcError(error.message);
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (row === null || row === undefined || typeof row !== "object") {
    throw new OrganizerVerificationOperationError();
  }
  const record = row as Record<string, unknown>;
  return {
    caseId: String(record.case_id),
    publicReference: String(record.public_reference),
    status: String(record.status),
  };
}

function mapQueueRows(data: unknown): OrganizerVerificationQueueItem[] {
  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => {
    if (!isVerificationCaseStatus(row.status)) {
      throw new OrganizerVerificationOperationError();
    }
    return {
      caseId: String(row.case_id),
      organizerId: String(row.organizer_id),
      organizerSlug: String(row.organizer_slug),
      organizerName: String(row.organizer_name),
      publicReference: String(row.public_reference),
      status: row.status,
      submittedBy: typeof row.submitted_by === "string" ? row.submitted_by : null,
      submittedAt: String(row.submitted_at),
      discordEvidenceRef:
        typeof row.discord_evidence_ref === "string" ? row.discord_evidence_ref : null,
      trustState: assertKnownTrustState(row.trust_state),
    };
  });
}

export async function listPendingOrganizerVerifications(
  client: SupabaseClient,
  limit = 50,
): Promise<OrganizerVerificationQueueItem[]> {
  if (!ORGANIZER_VERIFICATION_ENABLED) {
    throw new OrganizerVerificationDisabledError();
  }
  await requireSuperAdmin(client);

  const { data, error } = await client.rpc("list_pending_organizer_verifications", {
    p_limit: limit,
  });
  if (error) {
    if (error.message?.toLowerCase().includes("forbidden")) {
      throw new ForbiddenSuperAdminError();
    }
    throw new OrganizerVerificationOperationError();
  }

  return mapQueueRows(data);
}

export async function listConfirmedOrganizerVerifications(
  client: SupabaseClient,
  limit = 50,
): Promise<OrganizerVerificationQueueItem[]> {
  if (!ORGANIZER_VERIFICATION_ENABLED) {
    throw new OrganizerVerificationDisabledError();
  }
  await requireSuperAdmin(client);

  const { data, error } = await client.rpc("list_confirmed_organizer_verifications", {
    p_limit: limit,
  });
  if (error) {
    if (error.message?.toLowerCase().includes("forbidden")) {
      throw new ForbiddenSuperAdminError();
    }
    throw new OrganizerVerificationOperationError();
  }

  return mapQueueRows(data);
}

export async function listOrganizerVerificationDecisions(
  client: SupabaseClient,
  caseId: string,
  limit = 50,
): Promise<OrganizerVerificationDecisionRow[]> {
  if (!ORGANIZER_VERIFICATION_ENABLED) {
    throw new OrganizerVerificationDisabledError();
  }
  await requireSuperAdmin(client);

  const { data, error } = await client.rpc("list_organizer_verification_decisions", {
    p_case_id: caseId,
    p_limit: limit,
  });
  if (error) {
    if (error.message?.toLowerCase().includes("forbidden")) {
      throw new ForbiddenSuperAdminError();
    }
    throw new OrganizerVerificationOperationError();
  }

  return ((data ?? []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    caseId: String(row.case_id),
    organizerId: String(row.organizer_id),
    actorId: String(row.actor_id),
    fromStatus: String(row.from_status),
    toStatus: String(row.to_status),
    reason: typeof row.reason === "string" ? row.reason : null,
    discordEvidenceRef:
      typeof row.discord_evidence_ref === "string" ? row.discord_evidence_ref : null,
    createdAt: String(row.created_at),
  }));
}

export async function decideOrganizerVerification(
  client: SupabaseClient,
  input: {
    caseId: string;
    decision: VerificationDecision;
    reason?: string | undefined;
    discordEvidenceRef?: string | undefined;
  },
): Promise<void> {
  if (!ORGANIZER_VERIFICATION_ENABLED) {
    throw new OrganizerVerificationDisabledError();
  }
  await requireSuperAdmin(client);

  const parsed = decideOrganizerVerificationSchema.safeParse(input);
  if (!parsed.success || !isVerificationDecision(parsed.data.decision)) {
    throw new OrganizerVerificationValidationError();
  }

  if (
    (parsed.data.decision === "reject" || parsed.data.decision === "revoke") &&
    (!parsed.data.reason || parsed.data.reason.trim().length < 5)
  ) {
    throw new OrganizerVerificationValidationError(
      "A reason of at least 5 characters is required.",
    );
  }

  const { error } = await client.rpc("decide_organizer_verification", {
    p_case_id: parsed.data.caseId,
    p_decision: parsed.data.decision,
    p_reason: parsed.data.reason ?? null,
    p_discord_evidence_ref: parsed.data.discordEvidenceRef ?? null,
  });
  if (error) {
    mapRpcError(error.message);
  }
}
