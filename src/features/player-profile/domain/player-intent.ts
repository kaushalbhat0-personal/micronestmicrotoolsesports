// Private player journey intent (P29.3-B).
// Preferences only — not credentials, verification, permissions, or membership.

export const PLAYER_KINDS = ["competitive", "aspiring", "casual"] as const;
export type PlayerKind = (typeof PLAYER_KINDS)[number];

export const TEAM_SITUATIONS = ["has_team", "looking", "solo"] as const;
export type TeamSituation = (typeof TEAM_SITUATIONS)[number];

export const PLAYER_KIND_LABELS: Record<PlayerKind, string> = {
  competitive: "Competitive player",
  aspiring: "Aspiring player",
  casual: "Casual gamer",
};

export const TEAM_SITUATION_LABELS: Record<TeamSituation, string> = {
  has_team: "I already have a team",
  looking: "I'm looking for a team",
  solo: "I currently play solo",
};

export interface PlayerIntent {
  player_kind: PlayerKind | null;
  team_situation: TeamSituation | null;
  intent_updated_at: string | null;
}

export function isPlayerKind(value: unknown): value is PlayerKind {
  return (
    typeof value === "string" &&
    (PLAYER_KINDS as readonly string[]).includes(value)
  );
}

export function isTeamSituation(value: unknown): value is TeamSituation {
  return (
    typeof value === "string" &&
    (TEAM_SITUATIONS as readonly string[]).includes(value)
  );
}

export function intentIsUnset(intent: {
  player_kind: PlayerKind | null;
  team_situation: TeamSituation | null;
}): boolean {
  return intent.player_kind === null && intent.team_situation === null;
}
