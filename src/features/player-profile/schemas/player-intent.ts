import { z } from "zod";
import { PLAYER_KINDS, TEAM_SITUATIONS } from "../domain/player-intent";

// Dedicated intent writer input (P29.3-B).
// Both fields optional/nullable: omitted → treated as null by call sites that
// always send both; explicit null clears. Empty object clears both.
// Rejects unknown keys (mass-assignment closure) and invalid enum strings.

export const setPlayerIntentInputSchema = z
  .object({
    player_kind: z.enum(PLAYER_KINDS).nullable().optional(),
    team_situation: z.enum(TEAM_SITUATIONS).nullable().optional(),
  })
  .strict();

export type SetPlayerIntentInput = z.infer<typeof setPlayerIntentInputSchema>;
