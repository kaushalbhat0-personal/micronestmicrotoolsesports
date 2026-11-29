// Organizer workspace server actions (P9 + P27.1).
// Self-service create is enabled via create_own_organizer RPC.
// Tournament draft/update actions remain disabled (ORGANIZER_WRITES_ENABLED).

"use server";

import { revalidatePath } from "next/cache";
import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import {
  OrganizerDirectoryValidationError,
  OrganizerOperationError,
  OrganizerSelfCreateDisabledError,
  OrganizerWriteDisabledError,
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
import { recordProductEventSafe } from "@/features/product-analytics/server/record-event";
import { createClient } from "@/lib/supabase/server";
import {
  ORGANIZER_CREATE_SUCCESS_MESSAGE,
  ORGANIZER_VERIFICATION_REQUEST_SUCCESS_MESSAGE,
  ORGANIZER_WORKSPACE_DISABLED_MESSAGE,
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
  if (!parsed.ok) {
    return { ok: false, message: parsed.message ?? "Check the highlighted fields and try again." };
  }
  void parsed;
  return { ok: false, message: ORGANIZER_WORKSPACE_DISABLED_MESSAGE };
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
  if (!parsed.ok) {
    return { ok: false, message: parsed.message ?? "Check the highlighted fields and try again." };
  }
  void parsed;
  // Preserve WriteDisabled semantics for tournament path.
  void OrganizerWriteDisabledError;
  return { ok: false, message: ORGANIZER_WORKSPACE_DISABLED_MESSAGE };
}
