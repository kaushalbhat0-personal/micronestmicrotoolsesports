/**
 * Homepage illustrative player showcase (P22).
 * Local assets only — never presented as real FRAGIX registry players.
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
    handle: "DEMO_IGL",
    roleLabel: "In-Game Leader",
    game: "BGMI",
    region: "India (illustrative)",
    statusLabel: "DEMO",
    imageSrc: "/assets/demo-players/demo-igl.webp",
    imageAlt: "Illustrative demo player portrait — In-Game Leader specimen, not a real FRAGIX player",
  },
  {
    id: "demo-assaulter",
    handle: "DEMO_ASSAULTER",
    roleLabel: "Entry Fragger",
    game: "BGMI",
    region: "India (illustrative)",
    statusLabel: "DEMO",
    imageSrc: "/assets/demo-players/demo-assaulter.webp",
    imageAlt: "Illustrative demo player portrait — Entry Fragger specimen, not a real FRAGIX player",
  },
  {
    id: "demo-sniper",
    handle: "DEMO_SNIPER",
    roleLabel: "Long-Range Specialist",
    game: "BGMI",
    region: "India (illustrative)",
    statusLabel: "DEMO",
    imageSrc: "/assets/demo-players/demo-sniper.webp",
    imageAlt: "Illustrative demo player portrait — Long-Range Specialist specimen, not a real FRAGIX player",
  },
  {
    id: "demo-support",
    handle: "DEMO_SUPPORT",
    roleLabel: "Team Support",
    game: "BGMI",
    region: "India (illustrative)",
    statusLabel: "DEMO",
    imageSrc: "/assets/demo-players/demo-support.webp",
    imageAlt: "Illustrative demo player portrait — Team Support specimen, not a real FRAGIX player",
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
