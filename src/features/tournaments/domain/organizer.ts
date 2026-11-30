// P3 tournaments domain — organizer reference.
// Organizers are NOT necessarily organizations: an organizer is either an
// independent organizer or an organization, and the reference carries no
// authority by itself. `verified` mirrors organiser trust_state === confirmed
// from public RPCs (P27.1+). Verification is not tournament endorsement.

export const ORGANIZER_KINDS = ["independent", "organization"] as const;

export type OrganizerKind = (typeof ORGANIZER_KINDS)[number];

export function isOrganizerKind(value: unknown): value is OrganizerKind {
  return typeof value === "string" && (ORGANIZER_KINDS as ReadonlyArray<string>).includes(value);
}

export interface OrganizerRef {
  readonly kind: OrganizerKind;
  readonly name: string;
  /** Public organizer slug when one exists; null for unlisted organizers. */
  readonly slug: string | null;
  /** True when organiser trust_state is confirmed. Not a tournament endorsement. */
  readonly verified: boolean;
}

export function isOrganizerRef(value: unknown): value is OrganizerRef {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    isOrganizerKind(record["kind"]) &&
    typeof record["name"] === "string" &&
    (record["name"] as string).trim().length >= 2 &&
    (record["name"] as string).length <= 80 &&
    (typeof record["slug"] === "string" || record["slug"] === null) &&
    typeof record["verified"] === "boolean"
  );
}

export const ORGANIZER_TRUST_NOTE =
  "Organizer identity is self-declared. Verification arrives with a later decision — nothing here is a verified badge.";

export const ORGANIZER_VERIFIED_TRUST_NOTE =
  "Organiser identity is platform-verified. Tournament approval is separate — a listing here is not a FRAGIX endorsement of the event.";

export function organizerTrustNote(verified: boolean): string {
  return verified ? ORGANIZER_VERIFIED_TRUST_NOTE : ORGANIZER_TRUST_NOTE;
}

export function organizerKindLabel(kind: OrganizerKind): string {
  return kind === "organization" ? "Organization" : "Independent organizer";
}
