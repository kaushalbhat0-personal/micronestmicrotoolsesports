// P29.3-C — Intent-aware dashboard section ordering (pure, no I/O).
// Intent changes recommendation order and copy only — never permissions.

import type { PlayerKind, TeamSituation } from "./player-intent";
import { intentIsUnset } from "./player-intent";

export const DASHBOARD_SECTION_IDS = [
  "my_teams",
  "tournaments",
  "recruiting_teams",
  "discover_players",
  "tools",
  "profile_readiness",
] as const;

export type DashboardSectionId = (typeof DASHBOARD_SECTION_IDS)[number];

export interface DashboardOrderContext {
  player_kind: PlayerKind | null;
  team_situation: TeamSituation | null;
  /** True only when the session has real managed team memberships. */
  hasManagedTeams: boolean;
}

const KIND_BASE: Record<PlayerKind, readonly DashboardSectionId[]> = {
  competitive: [
    "my_teams",
    "tournaments",
    "tools",
    "discover_players",
    "recruiting_teams",
    "profile_readiness",
  ],
  aspiring: [
    "recruiting_teams",
    "discover_players",
    "tournaments",
    "my_teams",
    "tools",
    "profile_readiness",
  ],
  casual: [
    "discover_players",
    "recruiting_teams",
    "tools",
    "my_teams",
    "tournaments",
    "profile_readiness",
  ],
};

const GENERIC_ORDER: readonly DashboardSectionId[] = [
  "profile_readiness",
  "my_teams",
  "tournaments",
  "recruiting_teams",
  "discover_players",
  "tools",
];

function moveToFront(
  order: DashboardSectionId[],
  id: DashboardSectionId,
): DashboardSectionId[] {
  const next = order.filter((item) => item !== id);
  next.unshift(id);
  return next;
}

/**
 * Returns ordered section ids for the player home.
 * Unset intent (both null) → generic order matching the pre-P29.3-C layout emphasis.
 */
export function orderPlayerDashboardSections(
  context: DashboardOrderContext,
): DashboardSectionId[] {
  if (intentIsUnset(context)) {
    return [...GENERIC_ORDER];
  }

  let order: DashboardSectionId[] =
    context.player_kind !== null
      ? [...KIND_BASE[context.player_kind]]
      : [...GENERIC_ORDER];

  // Team-situation modifiers — never infer membership from has_team alone.
  if (context.team_situation === "has_team" && context.hasManagedTeams) {
    order = moveToFront(order, "my_teams");
  }

  // Looking: prioritize recruiting for competitive / aspiring; casual keeps social first.
  if (context.team_situation === "looking") {
    if (context.player_kind !== "casual") {
      order = moveToFront(order, "recruiting_teams");
    }
    if (context.hasManagedTeams) {
      order = moveToFront(order, "my_teams");
    }
  }

  if (context.team_situation === "solo") {
    order = moveToFront(order, "discover_players");
    // Competitive / aspiring solo: recruiting discovery after social discovery.
    if (
      context.player_kind === "competitive" ||
      context.player_kind === "aspiring"
    ) {
      // Ensure discover stays first, recruiting second among discovery lanes.
      const without = order.filter(
        (id) => id !== "discover_players" && id !== "recruiting_teams",
      );
      order = ["discover_players", "recruiting_teams", ...without];
    }
  }

  return order;
}

export function dashboardIntroCopy(context: DashboardOrderContext): {
  eyebrow: string;
  title: string;
  lede: string;
} {
  if (intentIsUnset(context)) {
    return {
      eyebrow: "Player home",
      title: "Your competitive hub",
      lede: "Profile, teams, tournaments and tools — in one place.",
    };
  }

  if (context.player_kind === "competitive") {
    return {
      eyebrow: "Competitive path",
      title: "Stay match-ready",
      lede: "Team workspace, published tournaments and competitive tools come first.",
    };
  }
  if (context.player_kind === "aspiring") {
    return {
      eyebrow: "Aspiring path",
      title: "Find your next step",
      lede: "Recruiting teams, player discovery and competitions are highlighted for you.",
    };
  }
  if (context.player_kind === "casual") {
    return {
      eyebrow: "Casual path",
      title: "Play with people",
      lede: "Discover players and public teams, then open tools when you need them.",
    };
  }

  // Situation-only (kind unset)
  if (context.team_situation === "looking") {
    return {
      eyebrow: "Looking for a team",
      title: "Explore open squads",
      lede: "Recruiting teams and player discovery are surfaced first.",
    };
  }
  if (context.team_situation === "has_team") {
    return {
      eyebrow: "With a team",
      title: "Your squad comes first",
      lede: "Open your team workspace when you have membership, then compete and discover.",
    };
  }
  if (context.team_situation === "solo") {
    return {
      eyebrow: "Playing solo",
      title: "Discover what’s next",
      lede: "Find players and teams, or jump into tournaments and tools anytime.",
    };
  }

  return {
    eyebrow: "Player home",
    title: "Your competitive hub",
    lede: "Profile, teams, tournaments and tools — in one place.",
  };
}

/** True when dashboard should use personalized recommendation layout. */
export function shouldPersonalizeDashboard(context: {
  player_kind: PlayerKind | null;
  team_situation: TeamSituation | null;
}): boolean {
  return !intentIsUnset(context);
}
