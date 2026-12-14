// Dedicated private intent writer (P29.3-B).
// Mirrors the consent-writer security pattern:
// - AUTHENTICATED OWNER client only (call-site injects; no service-role)
// - Identity exclusively from auth.getUser() / auth.uid() inside DEFINER
// - Never accepts a target user ID
// - Enum validation at Zod + database boundary
// - Clearing to NULL is supported
// - Does not widen generic profile UPDATE grants

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  SuspendedError,
  UnauthenticatedError,
} from "../domain/app-user";
import {
  isPlayerKind,
  isTeamSituation,
  type PlayerIntent,
  type PlayerKind,
  type TeamSituation,
} from "../domain/player-intent";
import {
  ProfileNotFoundError,
  ProfileOperationError,
  ProfileValidationError,
} from "../domain/player-profile";
import { setPlayerIntentInputSchema } from "../schemas/player-intent";
import { ensureAppUser } from "./ensure-app-user";

interface IntentRow {
  user_id: string;
  player_kind: string | null;
  team_situation: string | null;
  intent_updated_at: string | null;
}

interface PostgrestErrorLike {
  code?: string;
  message?: string;
}

function isPostgrestError(value: unknown): value is PostgrestErrorLike {
  return (
    typeof value === "object" &&
    value !== null &&
    ("code" in value || "message" in value)
  );
}

function toPlayerIntent(row: IntentRow): PlayerIntent {
  const kind = row.player_kind;
  const situation = row.team_situation;
  return {
    player_kind: isPlayerKind(kind) ? kind : null,
    team_situation: isTeamSituation(situation) ? situation : null,
    intent_updated_at: row.intent_updated_at,
  };
}

/**
 * Persist the caller's private journey intent via set_player_intent.
 * Pass null for either field to clear it. Both null clears intent entirely.
 */
export async function setPlayerIntent(
  client: SupabaseClient,
  input: unknown,
): Promise<PlayerIntent> {
  const parsedResult = setPlayerIntentInputSchema.safeParse(input);
  if (!parsedResult.success) {
    throw new ProfileValidationError();
  }
  const parsed = parsedResult.data;

  const {
    data: { user },
    error: userError,
  } = await client.auth.getUser();
  if (userError || !user) {
    throw new UnauthenticatedError();
  }

  await ensureAppUser(client);

  const playerKind: PlayerKind | null = parsed.player_kind ?? null;
  const teamSituation: TeamSituation | null = parsed.team_situation ?? null;

  const { data, error } = await client.rpc("set_player_intent", {
    p_player_kind: playerKind,
    p_team_situation: teamSituation,
  });

  if (error) {
    if (isPostgrestError(error)) {
      if (error.code === "28000") {
        const message = String(error.message ?? "").toLowerCase();
        if (message.includes("not authenticated")) {
          throw new UnauthenticatedError();
        }
        throw new SuspendedError();
      }
      if (error.code === "22000") {
        throw new ProfileValidationError();
      }
      if (error.code === "02000") {
        try {
          await ensureAppUser(client);
        } catch (e: unknown) {
          if (e instanceof SuspendedError) {
            throw e;
          }
        }
        throw new ProfileNotFoundError();
      }
      // CHECK / constraint residual
      if (error.code === "23514") {
        throw new ProfileValidationError();
      }
    }
    throw new ProfileOperationError();
  }

  const rows = (data ?? []) as IntentRow[];
  if (rows.length === 0) {
    try {
      await ensureAppUser(client);
    } catch (e: unknown) {
      if (e instanceof SuspendedError) {
        throw e;
      }
    }
    throw new ProfileNotFoundError();
  }
  if (rows.length !== 1) {
    throw new ProfileOperationError();
  }
  const row = rows[0] as IntentRow;
  if (row.user_id !== user.id) {
    throw new ProfileOperationError();
  }
  return toPlayerIntent(row);
}
