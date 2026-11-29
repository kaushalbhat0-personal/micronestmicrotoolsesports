"use server";

import { revalidatePath } from "next/cache";
import {
  OrganizerVerificationForbiddenError,
  OrganizerVerificationOperationError,
  OrganizerVerificationValidationError,
  isVerificationDecision,
} from "@/features/organizers/domain/verification";
import { decideOrganizerVerification } from "@/features/organizers/server/organizer-verification";
import {
  ForbiddenSuperAdminError,
  UnauthenticatedError,
} from "@/lib/auth/require-super-admin";
import { createClient } from "@/lib/supabase/server";

export type OrganizerVerificationActionState = {
  ok: boolean;
  message: string;
};

export async function decideOrganizerVerificationAction(
  _prev: OrganizerVerificationActionState,
  formData: FormData,
): Promise<OrganizerVerificationActionState> {
  const caseId = String(formData.get("case_id") ?? "").trim();
  const decisionRaw = String(formData.get("decision") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();
  const discordEvidenceRef = String(formData.get("discord_evidence_ref") ?? "").trim();

  if (!isVerificationDecision(decisionRaw)) {
    return { ok: false, message: "Invalid decision." };
  }

  const client = await createClient();
  try {
    await decideOrganizerVerification(client, {
      caseId,
      decision: decisionRaw,
      reason: reason.length > 0 ? reason : undefined,
      discordEvidenceRef: discordEvidenceRef.length > 0 ? discordEvidenceRef : undefined,
    });
    revalidatePath("/workspace/moderation/organizers");
    revalidatePath("/workspace/organizer");
    return { ok: true, message: `Decision recorded: ${decisionRaw}.` };
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return { ok: false, message: "Sign in required." };
    }
    if (error instanceof ForbiddenSuperAdminError || error instanceof OrganizerVerificationForbiddenError) {
      return { ok: false, message: "Not allowed." };
    }
    if (error instanceof OrganizerVerificationValidationError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof OrganizerVerificationOperationError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: "Could not record decision. Please retry." };
  }
}
