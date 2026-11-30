"use server";

import { revalidatePath } from "next/cache";
import {
  TournamentModerationDisabledError,
  TournamentModerationForbiddenError,
  TournamentModerationOperationError,
  TournamentModerationValidationError,
  isTournamentModerationDecision,
  moderationDecisionLabel,
  tournamentStatusLabel,
} from "@/features/tournaments/domain/moderation";
import type { OrganizerTournamentLifecycle } from "@/features/organizers/domain/permissions";
import { decideTournamentModeration } from "@/features/tournaments/server/tournament-moderation";
import {
  ForbiddenSuperAdminError,
  UnauthenticatedError,
} from "@/lib/auth/require-super-admin";
import { createClient } from "@/lib/supabase/server";

export type TournamentModerationActionState = {
  ok: boolean;
  message: string;
};

export async function decideTournamentModerationAction(
  _prev: TournamentModerationActionState,
  formData: FormData,
): Promise<TournamentModerationActionState> {
  const tournamentId = String(formData.get("tournament_id") ?? "").trim();
  const decisionRaw = String(formData.get("decision") ?? "").trim();
  const reason = String(formData.get("reason") ?? "").trim();

  if (!isTournamentModerationDecision(decisionRaw)) {
    return { ok: false, message: "Invalid decision." };
  }
  if (tournamentId.length === 0) {
    return { ok: false, message: "Missing tournament reference." };
  }

  const client = await createClient();
  try {
    const result = await decideTournamentModeration(client, {
      tournamentId,
      decision: decisionRaw,
      reason,
    });
    revalidatePath("/workspace/moderation/tournaments");
    revalidatePath("/workspace/organizer/tournaments");
    revalidatePath(`/workspace/organizer/tournaments/${result.id}/edit`);
    revalidatePath("/tournaments");
    const lifecycleLabel =
      result.lifecycle === "draft" ||
      result.lifecycle === "submitted" ||
      result.lifecycle === "published" ||
      result.lifecycle === "unpublished" ||
      result.lifecycle === "archived"
        ? tournamentStatusLabel(result.lifecycle as OrganizerTournamentLifecycle)
        : result.lifecycle;
    return {
      ok: true,
      message: `Decision recorded: ${moderationDecisionLabel(decisionRaw)}. Status is now ${lifecycleLabel}.`,
    };
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return { ok: false, message: "Sign in required." };
    }
    if (
      error instanceof ForbiddenSuperAdminError ||
      error instanceof TournamentModerationForbiddenError
    ) {
      return { ok: false, message: "Not allowed." };
    }
    if (error instanceof TournamentModerationValidationError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof TournamentModerationDisabledError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof TournamentModerationOperationError) {
      return { ok: false, message: error.message };
    }
    return { ok: false, message: "Could not record decision. Please retry." };
  }
}
