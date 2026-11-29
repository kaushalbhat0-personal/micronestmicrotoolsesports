/**
 * Homepage fictional player spotlight (P25.1).
 * Local assets only — fictional showcase identities, never real FRAGIX players.
 * Future: replace DEMO_SHOWCASE_PLAYERS with eligible registry projections
 * that reuse existing ownership/completeness/discoverability rules.
 */

export type DemoShowcasePlayer = {
  id: string;
  handle: string;
  roleLabel: string;
  game: string;
  region: string;
  statusLabel: string;
  imageSrc: string;
  imageAlt: string;
};

export const DEMO_SHOWCASE_PLAYERS: ReadonlyArray<DemoShowcasePlayer> = [
  {
    id: "demo-igl",
    handle: "ARJUN",
    roleLabel: "In-Game Leader",
    game: "BGMI",
    region: "India",
    statusLabel: "FICTIONAL",
    imageSrc: "/assets/demo-players/demo-igl.webp",
    imageAlt: "Fictional showcase portrait — In-Game Leader. not a real FRAGIX player",
  },
  {
    id: "demo-assaulter",
    handle: "RAZOR",
    roleLabel: "Entry Fragger",
    game: "BGMI",
    region: "India",
    statusLabel: "FICTIONAL",
    imageSrc: "/assets/demo-players/demo-assaulter.webp",
    imageAlt: "Fictional showcase portrait — Entry Fragger. not a real FRAGIX player",
  },
  {
    id: "demo-sniper",
    handle: "FROST",
    roleLabel: "Sniper",
    game: "BGMI",
    region: "India",
    statusLabel: "FICTIONAL",
    imageSrc: "/assets/demo-players/demo-sniper.webp",
    imageAlt: "Fictional showcase portrait — Sniper. not a real FRAGIX player",
  },
  {
    id: "demo-support",
    handle: "NOVA",
    roleLabel: "Support",
    game: "BGMI",
    region: "India",
    statusLabel: "FICTIONAL",
    imageSrc: "/assets/demo-players/demo-support.webp",
    imageAlt: "Fictional showcase portrait — Support. not a real FRAGIX player",
  },
] as const;

/** Looping index math for the showcase carousel (pure; unit-tested). */
export function wrapShowcaseIndex(current: number, delta: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return ((current + delta) % total + total) % total;
}

/** Public fields allowed if/when live registry players replace demos. */
export const SHOWCASE_PUBLIC_FIELDS = [
  "handle",
  "display_name",
  "avatar_url",
  "primary_role",
  "region_code",
  "game_name",
] as const;

export const SHOWCASE_FORBIDDEN_FIELDS = [
  "game_user_id",
  "evidence",
  "reviewer",
  "ownership_case",
] as const;
