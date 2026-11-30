// Tournament URL slug generation (UI-01E).
// Display preview + server boundary only — RPC still receives p_slug.
// Does not rename existing slugs (immutability stays in DB/Zod/RPC).

export const TOURNAMENT_SLUG_MIN_LENGTH = 2;
export const TOURNAMENT_SLUG_MAX_LENGTH = 80;
export const TOURNAMENT_SLUG_FALLBACK = "tournament" as const;
/** Max RPC attempts when uniqueness collides (base + -2 … -N). */
export const TOURNAMENT_SLUG_MAX_ALLOCATION_ATTEMPTS = 20;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Deterministic title → URL-safe slug.
 * Examples:
 * - "FRAGIX BGMI Championship 2026" → "fragix-bgmi-championship-2026"
 * - "Pune Scrims: Season 2" → "pune-scrims-season-2"
 * - "BGMI ₹1 Lakh Showdown" → "bgmi-1-lakh-showdown"
 */
export function slugifyTournamentTitle(title: string): string {
  const strippedCurrency = title
    .replace(/₹/g, "")
    .replace(/[\u20B9]/g, ""); // U+20B9 rupee sign (same as ₹)

  const ascii = strippedCurrency
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

  const hyphenated = ascii
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (hyphenated.length === 0) {
    return TOURNAMENT_SLUG_FALLBACK;
  }

  const clipped = hyphenated.slice(0, TOURNAMENT_SLUG_MAX_LENGTH).replace(/-+$/g, "");
  if (clipped.length < TOURNAMENT_SLUG_MIN_LENGTH) {
    return TOURNAMENT_SLUG_FALLBACK;
  }
  return clipped;
}

export function isValidTournamentSlug(value: string): boolean {
  return (
    SLUG_PATTERN.test(value) &&
    value.length >= TOURNAMENT_SLUG_MIN_LENGTH &&
    value.length <= TOURNAMENT_SLUG_MAX_LENGTH
  );
}

/**
 * First attempt uses the base slug; subsequent attempts append `-2`, `-3`, …
 * Truncates the base so the full candidate stays within max length.
 */
export function tournamentSlugCandidate(baseSlug: string, attempt: number): string {
  const safeBase = isValidTournamentSlug(baseSlug)
    ? baseSlug
    : slugifyTournamentTitle(baseSlug);

  if (attempt <= 1) {
    return safeBase;
  }

  const suffix = `-${attempt}`;
  const maxBaseLen = TOURNAMENT_SLUG_MAX_LENGTH - suffix.length;
  let truncated = safeBase.slice(0, Math.max(TOURNAMENT_SLUG_MIN_LENGTH, maxBaseLen));
  truncated = truncated.replace(/-+$/g, "");
  if (truncated.length < TOURNAMENT_SLUG_MIN_LENGTH) {
    truncated = TOURNAMENT_SLUG_FALLBACK.slice(0, maxBaseLen);
  }
  const candidate = `${truncated}${suffix}`;
  return isValidTournamentSlug(candidate) ? candidate : `${TOURNAMENT_SLUG_FALLBACK}${suffix}`;
}

/** Public path preview for organisers (no leading slash required by caller). */
export function tournamentPublicPathPreview(slug: string): string {
  const safe = isValidTournamentSlug(slug) ? slug : slugifyTournamentTitle(slug);
  return `/tournaments/${safe}`;
}
