// Optional intent onboarding actions (P29.3-B).
// Thin orchestration: session client → setPlayerIntent → redirect.
// Skip never writes. Never accepts a target user id.

"use server";

import type { Route } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { SuspendedError } from "@/features/player-profile/domain/app-user";
import {
  isPlayerKind,
  isTeamSituation,
  type PlayerKind,
  type TeamSituation,
} from "@/features/player-profile/domain/player-intent";
import {
  ProfileNotFoundError,
  ProfileValidationError,
} from "@/features/player-profile/domain/player-profile";
import { setPlayerIntent } from "@/features/player-profile/server/player-intent";
import { createClient } from "@/lib/supabase/server";

export interface IntentOnboardingActionState {
  ok: boolean;
  message: string;
}

function parseOptionalEnum(
  raw: FormDataEntryValue | null,
  check: (v: unknown) => boolean,
): string | null {
  if (raw === null) {
    return null;
  }
  const value = String(raw).trim();
  if (value.length === 0) {
    return null;
  }
  return check(value) ? value : value;
}

export async function saveIntentOnboardingAction(
  _prev: IntentOnboardingActionState,
  formData: FormData,
): Promise<IntentOnboardingActionState> {
  const client = await createClient();
  const kindRaw = parseOptionalEnum(formData.get("player_kind"), isPlayerKind);
  const situationRaw = parseOptionalEnum(
    formData.get("team_situation"),
    isTeamSituation,
  );

  if (kindRaw !== null && !isPlayerKind(kindRaw)) {
    return { ok: false, message: "Choose a valid player kind, or leave it blank." };
  }
  if (situationRaw !== null && !isTeamSituation(situationRaw)) {
    return {
      ok: false,
      message: "Choose a valid team situation, or leave it blank.",
    };
  }

  const playerKind: PlayerKind | null = isPlayerKind(kindRaw) ? kindRaw : null;
  const teamSituation: TeamSituation | null = isTeamSituation(situationRaw)
    ? situationRaw
    : null;

  try {
    await setPlayerIntent(client, {
      player_kind: playerKind,
      team_situation: teamSituation,
    });
  } catch (error) {
    if (error instanceof SuspendedError) {
      return {
        ok: false,
        message: "Your account is suspended. Contact support to restore access.",
      };
    }
    if (error instanceof ProfileNotFoundError) {
      return {
        ok: false,
        message: "Create your player profile before saving how you play.",
      };
    }
    if (error instanceof ProfileValidationError) {
      return { ok: false, message: "Those choices are not valid. Please retry." };
    }
    return { ok: false, message: "Could not save your preferences. Please retry." };
  }

  revalidatePath("/onboarding/intent");
  revalidatePath("/settings/profile");
  revalidatePath("/workspace/player");
  redirect("/workspace/player" as Route);
}

export async function skipIntentOnboardingAction(): Promise<void> {
  // No write — intent remains NULL. Existing-player prompt may appear later.
  revalidatePath("/workspace/player");
  redirect("/workspace/player" as Route);
}
