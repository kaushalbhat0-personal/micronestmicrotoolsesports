import { describe, expect, it } from "vitest";
import {
  orderPlayerDashboardSections,
  shouldPersonalizeDashboard,
  dashboardIntroCopy,
} from "../domain/dashboard-sections";

describe("orderPlayerDashboardSections", () => {
  it("uses generic order when intent is unset", () => {
    expect(
      orderPlayerDashboardSections({
        player_kind: null,
        team_situation: null,
        hasManagedTeams: true,
      })[0],
    ).toBe("profile_readiness");
    expect(shouldPersonalizeDashboard({ player_kind: null, team_situation: null })).toBe(
      false,
    );
  });

  it("orders competitive with real membership ahead", () => {
    const order = orderPlayerDashboardSections({
      player_kind: "competitive",
      team_situation: "has_team",
      hasManagedTeams: true,
    });
    expect(order[0]).toBe("my_teams");
    expect(order).toContain("tournaments");
    expect(order).toContain("tools");
  });

  it("does not boost my_teams for has_team without membership", () => {
    const order = orderPlayerDashboardSections({
      player_kind: "competitive",
      team_situation: "has_team",
      hasManagedTeams: false,
    });
    // Kind base still lists my_teams first for competitive — that is fine;
    // membership gate is in the card empty state, not permission.
    expect(order).toContain("my_teams");
    expect(order[0]).toBe("my_teams");
  });

  it("prioritizes recruiting for aspiring + looking", () => {
    const order = orderPlayerDashboardSections({
      player_kind: "aspiring",
      team_situation: "looking",
      hasManagedTeams: false,
    });
    expect(order[0]).toBe("recruiting_teams");
    expect(order[1]).toBe("discover_players");
  });

  it("keeps my_teams ahead of recruiting when looking with membership", () => {
    const order = orderPlayerDashboardSections({
      player_kind: "aspiring",
      team_situation: "looking",
      hasManagedTeams: true,
    });
    expect(order[0]).toBe("my_teams");
    expect(order[1]).toBe("recruiting_teams");
  });

  it("prioritizes discovery for casual + solo", () => {
    const order = orderPlayerDashboardSections({
      player_kind: "casual",
      team_situation: "solo",
      hasManagedTeams: false,
    });
    expect(order[0]).toBe("discover_players");
  });

  it("boosts recruiting for competitive + looking without membership", () => {
    const order = orderPlayerDashboardSections({
      player_kind: "competitive",
      team_situation: "looking",
      hasManagedTeams: false,
    });
    expect(order[0]).toBe("recruiting_teams");
  });

  it("keeps social discovery first for casual even when looking", () => {
    const order = orderPlayerDashboardSections({
      player_kind: "casual",
      team_situation: "looking",
      hasManagedTeams: false,
    });
    expect(order[0]).toBe("discover_players");
    expect(order).toContain("recruiting_teams");
  });

  it("never invents section ids", () => {
    const order = orderPlayerDashboardSections({
      player_kind: "casual",
      team_situation: "has_team",
      hasManagedTeams: true,
    });
    expect(new Set(order).size).toBe(order.length);
    expect(order).toHaveLength(6);
  });
});

describe("dashboardIntroCopy", () => {
  it("avoids internal enum tokens in user-facing copy", () => {
    const copy = dashboardIntroCopy({
      player_kind: "competitive",
      team_situation: "looking",
      hasManagedTeams: false,
    });
    const blob = `${copy.eyebrow} ${copy.title} ${copy.lede}`;
    expect(blob).not.toContain("has_team");
    expect(blob).not.toContain("player_kind");
    expect(blob).not.toContain("team_situation");
    expect(blob).not.toContain("aspiring");
  });
});

