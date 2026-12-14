import { describe, expect, it } from "vitest";
import { setPlayerIntentInputSchema } from "../schemas/player-intent";
import {
  intentIsUnset,
  isPlayerKind,
  isTeamSituation,
} from "../domain/player-intent";
import { PUBLIC_PROJECTION_COLUMNS } from "../domain/public-projection";

describe("player intent schema", () => {
  it("accepts valid enums and null clears", () => {
    expect(
      setPlayerIntentInputSchema.parse({
        player_kind: "competitive",
        team_situation: "looking",
      }),
    ).toEqual({
      player_kind: "competitive",
      team_situation: "looking",
    });
    expect(
      setPlayerIntentInputSchema.parse({
        player_kind: null,
        team_situation: null,
      }),
    ).toEqual({ player_kind: null, team_situation: null });
    expect(setPlayerIntentInputSchema.parse({})).toEqual({});
  });

  it("rejects invalid enums and unknown keys", () => {
    expect(
      setPlayerIntentInputSchema.safeParse({
        player_kind: "elite",
        team_situation: "solo",
      }).success,
    ).toBe(false);
    expect(
      setPlayerIntentInputSchema.safeParse({
        player_kind: "casual",
        team_situation: "recruiting",
      }).success,
    ).toBe(false);
    expect(
      setPlayerIntentInputSchema.safeParse({
        player_kind: "casual",
        user_id: "x",
      }).success,
    ).toBe(false);
  });
});

describe("player intent domain helpers", () => {
  it("narrows enums and detects unset intent", () => {
    expect(isPlayerKind("aspiring")).toBe(true);
    expect(isPlayerKind("pro")).toBe(false);
    expect(isTeamSituation("has_team")).toBe(true);
    expect(isTeamSituation("invited")).toBe(false);
    expect(
      intentIsUnset({ player_kind: null, team_situation: null }),
    ).toBe(true);
    expect(
      intentIsUnset({ player_kind: "casual", team_situation: null }),
    ).toBe(false);
  });

  it("keeps intent columns out of the frozen public projection", () => {
    const frozen = PUBLIC_PROJECTION_COLUMNS as readonly string[];
    expect(frozen).not.toContain("player_kind");
    expect(frozen).not.toContain("team_situation");
    expect(frozen).not.toContain("intent_updated_at");
    expect(frozen).toHaveLength(12);
  });
});
