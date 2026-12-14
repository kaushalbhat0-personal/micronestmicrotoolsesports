// Organizer workspace server actions (P9 + P27.1 + P27.2).
// Self-service create via create_own_organizer.
// Tournament draft/submit/withdraw via P27.2 DEFINER RPCs
// (TOURNAMENT_MODERATED_PUBLISHING_ENABLED). ORGANIZER_WRITES_ENABLED stays false.

"use server";

import { revalidatePath } from "next/cache";
import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import {
  OrganizerCreateForbiddenError,
  OrganizerDirectoryValidationError,
  OrganizerOperationError,
  OrganizerSelfCreateDisabledError,
} from "@/features/organizers/domain/organizer";
import {
  OrganizerVerificationDisabledError,
  OrganizerVerificationDuplicateError,
  OrganizerVerificationForbiddenError,
  OrganizerVerificationOperationError,
  OrganizerVerificationValidationError,
} from "@/features/organizers/domain/verification";
import { createOrganizerOp } from "@/features/organizers/server/organizer-writer";
import { requestOrganizerVerification } from "@/features/organizers/server/organizer-verification";
import {
  TournamentModerationDisabledError,
  TournamentModerationForbiddenError,
  TournamentModerationOperationError,
  TournamentModerationValidationError,
  TournamentModerationVerificationRequiredError,
} from "@/features/tournaments/domain/moderation";
import {
  createTournamentDraft,
  submitTournamentForReview,
  updateTournamentDraft,
  withdrawTournament,
} from "@/features/tournaments/server/tournament-moderation";
import { recordProductEventSafe } from "@/features/product-analytics/server/record-event";
import { createClient } from "@/lib/supabase/server";
import {
  ORGANIZER_CREATE_SUCCESS_MESSAGE,
  ORGANIZER_VERIFICATION_REQUEST_SUCCESS_MESSAGE,
  TOURNAMENT_DRAFT_CREATE_SUCCESS_MESSAGE,
  TOURNAMENT_DRAFT_UPDATE_SUCCESS_MESSAGE,
  TOURNAMENT_WITHDRAWN_UPDATE_SUCCESS_MESSAGE,
  TOURNAMENT_SUBMIT_SUCCESS_MESSAGE,
  TOURNAMENT_WITHDRAW_SUCCESS_MESSAGE,
  type OrganizerWorkspaceActionState,
} from "./_lib/boundary";
import {
  parseCreateOrganizerForm,
  parseCreateTournamentForm,
  parseUpdateTournamentForm,
} from "./_lib/forms";

async function requireSession(): Promise<boolean> {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  return user !== null;
}

function mapTournamentError(error: unknown): OrganizerWorkspaceActionState {
  if (error instanceof TournamentModerationVerificationRequiredError) {
    return { ok: false, message: error.message };
  }
  if (error instanceof TournamentModerationDisabledError) {
    return { ok: false, message: error.message };
  }
  if (error instanceof TournamentModerationForbiddenError) {
    return { ok: false, message: error.message };
  }
  if (error instanceof TournamentModerationValidationError) {
    return { ok: false, message: error.message };
  }
  if (error instanceof TournamentModerationOperationError) {
    return { ok: false, message: error.message };
  }
  if (error instanceof UnauthenticatedError) {
    return { ok: false, message: error.message };
  }
  if (error instanceof OrganizerDirectoryValidationError) {
    return { ok: false, message: "Check the highlighted fields and try again." };
  }
  return { ok: false, message: "Could not complete that tournament action. Please retry." };
}

export async function createOrganizerAction(
  _prev: OrganizerWorkspaceActionState,
  formData: FormData
): Promise<OrganizerWorkspaceActionState> {
  if (!(await requireSession())) {
    return { ok: false, message: new UnauthenticatedError().message };
  }
  const record: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    record[key] = value;
  }
  const parsed = parseCreateOrganizerForm(record);
  if (!parsed.ok || parsed.value === undefined) {
    return { ok: false, message: parsed.message ?? "Check the highlighted fields and try again." };
  }

  const client = await createClient();
  try {
    const created = await createOrganizerOp(client, parsed.value);
    revalidatePath("/workspace/organizer");
    revalidatePath("/onboarding/organiser");
    revalidatePath(`/organizers/${created.slug}`);
    await recordProductEventSafe({ eventName: "organiser_creation_completed" });
    return {
      ok: true,
      message: ORGANIZER_CREATE_SUCCESS_MESSAGE,
      nextHref: `/workspace/organizer?organizer=${created.id}`,
    };
  } catch (error) {
    if (error instanceof OrganizerSelfCreateDisabledError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof OrganizerCreateForbiddenError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof OrganizerDirectoryValidationError) {
      return {
        ok: false,
        message: "That organiser slug may already be taken, or a field needs fixing. Please retry.",
      };
    }
    if (error instanceof OrganizerOperationError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: "Could not create organiser. Please retry." };
  }
}

export async function requestOrganizerVerificationAction(
  _prev: OrganizerWorkspaceActionState,
  formData: FormData,
): Promise<OrganizerWorkspaceActionState> {
  if (!(await requireSession())) {
    return { ok: false, message: new UnauthenticatedError().message };
  }
  const organizerId = String(formData.get("organizer_id") ?? "").trim();
  if (organizerId.length === 0) {
    return { ok: false, message: "Missing organiser reference. Please retry." };
  }

  const client = await createClient();
  try {
    const result = await requestOrganizerVerification(client, organizerId);
    revalidatePath("/workspace/organizer");
    revalidatePath("/workspace/moderation/organizers");
    return {
      ok: true,
      message: `${ORGANIZER_VERIFICATION_REQUEST_SUCCESS_MESSAGE} Reference: ${result.publicReference}`,
    };
  } catch (error) {
    if (error instanceof OrganizerVerificationDisabledError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof OrganizerVerificationDuplicateError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof OrganizerVerificationForbiddenError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof OrganizerVerificationValidationError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof OrganizerVerificationOperationError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof UnauthenticatedError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: "Could not request verification. Please retry." };
  }
}

export async function createTournamentDraftAction(
  _prev: OrganizerWorkspaceActionState,
  formData: FormData
): Promise<OrganizerWorkspaceActionState> {
  if (!(await requireSession())) {
    return { ok: false, message: new UnauthenticatedError().message };
  }
  const record: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    record[key] = value;
  }
  const parsed = parseCreateTournamentForm(record);
  if (!parsed.ok || parsed.value === undefined) {
    return { ok: false, message: parsed.message ?? "Check the highlighted fields and try again." };
  }

  const client = await createClient();
  try {
    const created = await createTournamentDraft(client, parsed.value);
    revalidatePath("/workspace/organizer/tournaments");
    revalidatePath(`/workspace/organizer/tournaments/${created.id}/edit`);
    return {
      ok: true,
      message: TOURNAMENT_DRAFT_CREATE_SUCCESS_MESSAGE,
      nextHref: `/workspace/organizer/tournaments/${created.id}/edit`,
    };
  } catch (error) {
    return mapTournamentError(error);
  }
}

export async function updateTournamentDraftAction(
  _prev: OrganizerWorkspaceActionState,
  formData: FormData
): Promise<OrganizerWorkspaceActionState> {
  if (!(await requireSession())) {
    return { ok: false, message: new UnauthenticatedError().message };
  }
  const rawId = formData.get("tournament_id");
  if (typeof rawId !== "string" || rawId.trim() === "") {
    return { ok: false, message: "Missing tournament reference. Please retry." };
  }
  const record: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    record[key] = value;
  }
  const parsed = parseUpdateTournamentForm(rawId, record);
  if (!parsed.ok || parsed.value === undefined) {
    return { ok: false, message: parsed.message ?? "Check the highlighted fields and try again." };
  }

  const client = await createClient();
  try {
    const updated = await updateTournamentDraft(client, parsed.value);
    revalidatePath("/workspace/organizer/tournaments");
    revalidatePath(`/workspace/organizer/tournaments/${updated.id}/edit`);
    return {
      ok: true,
      message:
        updated.lifecycle === "unpublished"
          ? TOURNAMENT_WITHDRAWN_UPDATE_SUCCESS_MESSAGE
          : TOURNAMENT_DRAFT_UPDATE_SUCCESS_MESSAGE,
    };
  } catch (error) {
    return mapTournamentError(error);
  }
}

export async function submitTournamentForReviewAction(
  _prev: OrganizerWorkspaceActionState,
  formData: FormData,
): Promise<OrganizerWorkspaceActionState> {
  if (!(await requireSession())) {
    return { ok: false, message: new UnauthenticatedError().message };
  }
  const tournamentId = String(formData.get("tournament_id") ?? "").trim();
  if (tournamentId.length === 0) {
    return { ok: false, message: "Missing tournament reference. Please retry." };
  }

  const client = await createClient();
  try {
    const result = await submitTournamentForReview(client, tournamentId);
    revalidatePath("/workspace/organizer/tournaments");
    revalidatePath(`/workspace/organizer/tournaments/${result.id}/edit`);
    revalidatePath("/workspace/moderation/tournaments");
    return { ok: true, message: TOURNAMENT_SUBMIT_SUCCESS_MESSAGE };
  } catch (error) {
    return mapTournamentError(error);
  }
}

export async function withdrawTournamentAction(
  _prev: OrganizerWorkspaceActionState,
  formData: FormData,
): Promise<OrganizerWorkspaceActionState> {
  if (!(await requireSession())) {
    return { ok: false, message: new UnauthenticatedError().message };
  }
  const tournamentId = String(formData.get("tournament_id") ?? "").trim();
  const reason = String(formData.get("reason") ?? "");
  if (tournamentId.length === 0) {
    return { ok: false, message: "Missing tournament reference. Please retry." };
  }

  const client = await createClient();
  try {
    const result = await withdrawTournament(client, tournamentId, reason);
    revalidatePath("/workspace/organizer/tournaments");
    revalidatePath(`/workspace/organizer/tournaments/${result.id}/edit`);
    return { ok: true, message: TOURNAMENT_WITHDRAW_SUCCESS_MESSAGE };
  } catch (error) {
    return mapTournamentError(error);
  }
}
