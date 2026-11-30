/**
 * Homepage player spotlight contracts (UI surface only).
 * Eligibility is enforced solely by search_player_directory (C1A ownership gate).
 * Never add verification flags here — appearance in registry search is the proof.
 */

export type SpotlightPlayer = {
  handle: string;
  display_name: string;
  avatar_url: string | null;
  game_key: string;
  game_name: string;
  primary_role: string | null;
  region_code: string | null;
};

/** Looping index math for the spotlight carousel (pure; unit-tested). */
export function wrapSpotlightIndex(current: number, delta: number, total: number): number {
  if (total <= 0) {
    return 0;
  }
  return ((current + delta) % total + total) % total;
}

/** Auto-rotate interval (ms) — within the 5–7s product window. */
export const SPOTLIGHT_ROTATE_MS = 6_000;

export const SPOTLIGHT_LIMIT = 12;
