/** Mirrors SQL collectibles_normalize_display_name for unit tests. */
export function normalizeDisplayName(name: string): string | null {
  const normalized = name.trim().replace(/\s+/g, " ").toLowerCase();
  return normalized.length > 0 ? normalized : null;
}

export function isValidCollectibleSlug(slug: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) && slug.length >= 3 && slug.length <= 64;
}
