/** Canonical studio section anchors — accordion headings + hash/deep-link targets. */

export const STUDIO_SECTION_IDS = [
  "studio-personal",
  "studio-how-you-play",
  "studio-game",
  "studio-discovery",
  "bgmi-ownership-verification",
  "studio-account",
] as const;

export type StudioSectionId = (typeof STUDIO_SECTION_IDS)[number];

/** Section catalog for hash resolution and tests (not a visible nav row). */
export const STUDIO_SECTION_NAV = [
  { id: "studio-personal", href: "#studio-personal", label: "Identity" },
  { id: "studio-how-you-play", href: "#studio-how-you-play", label: "How you play" },
  { id: "studio-game", href: "#studio-game", label: "Game" },
  { id: "studio-discovery", href: "#studio-discovery", label: "Discovery" },
  {
    id: "bgmi-ownership-verification",
    href: "#bgmi-ownership-verification",
    label: "Trust",
  },
  { id: "studio-account", href: "#studio-account", label: "Account" },
] as const satisfies ReadonlyArray<{
  id: StudioSectionId;
  href: `#${StudioSectionId}`;
  label: string;
}>;

/**
 * Map any in-page hash (including nested Player ID panel) to an accordion section.
 * Returns null when the hash is unrelated.
 */
export function resolveStudioSectionId(hash: string): StudioSectionId | null {
  const normalized = hash.startsWith("#") ? hash.slice(1) : hash;
  if ((STUDIO_SECTION_IDS as readonly string[]).includes(normalized)) {
    return normalized as StudioSectionId;
  }
  // Nested target inside Game accordion (Part A deep-link).
  if (normalized === "bgmi-player-id-settings") {
    return "studio-game";
  }
  return null;
}

/** Navigation / hash: open only — never collapse an already-open section. */
export function ensureSectionOpen(
  open: ReadonlySet<string>,
  id: StudioSectionId,
): Set<string> {
  if (open.has(id)) {
    return new Set(open);
  }
  const next = new Set(open);
  next.add(id);
  return next;
}

/** Accordion title click: toggle that section independently. */
export function toggleSectionOpen(
  open: ReadonlySet<string>,
  id: StudioSectionId,
): Set<string> {
  const next = new Set(open);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
}
