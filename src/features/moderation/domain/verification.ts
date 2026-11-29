// P10 organiser verification workflow — states, evidence categories, role
// boundaries. Submission + Super Admin decide are enabled via the narrow
// ORGANIZER_VERIFICATION_ENABLED flag (organisers feature). Tournament
// moderation writes remain separately gated.

import {
  ORGANIZER_TRUST_STATES,
  type OrganizerTrustState,
} from "@/features/organizers/domain/trust";
import {
  ORGANIZER_VERIFICATION_ENABLED,
  canRequestVerification,
} from "@/features/organizers/domain/verification";
import type { OrganizerRole } from "@/features/organizers/domain/permissions";

/** Verification states reuse the frozen trust vocabulary (includes revoked). */
export const VERIFICATION_STATES: ReadonlyArray<OrganizerTrustState> = ORGANIZER_TRUST_STATES;

export type VerificationState = OrganizerTrustState;

export const VERIFICATION_EVIDENCE_CATEGORIES = [
  "business_registration",
  "event_history",
  "social_presence",
  "community_vouch",
  "direct_contact",
] as const;

export type VerificationEvidenceCategory =
  (typeof VERIFICATION_EVIDENCE_CATEGORIES)[number];

export function isVerificationEvidenceCategory(
  value: unknown,
): value is VerificationEvidenceCategory {
  return (
    typeof value === "string" &&
    (VERIFICATION_EVIDENCE_CATEGORIES as ReadonlyArray<string>).includes(value)
  );
}

/** Who may submit an organizer for verification: owner or admin only. Editors never submit. */
export const VERIFICATION_SUBMITTER_ROLES = ["owner", "admin"] as const;

export type VerificationSubmitterRole = (typeof VERIFICATION_SUBMITTER_ROLES)[number];

export interface VerificationTransition {
  readonly from: VerificationState;
  readonly to: VerificationState;
  readonly allowedBy: "moderator" | "submitter";
  readonly disabledReason: string | null;
}

const SUBMIT_DISABLED =
  "Verification submission is disabled: ORGANIZER_VERIFICATION_ENABLED is false.";
const MODERATION_DISABLED =
  "Verification decisions are disabled: ORGANIZER_VERIFICATION_ENABLED is false.";

function submitReason(): string | null {
  return ORGANIZER_VERIFICATION_ENABLED ? null : SUBMIT_DISABLED;
}

function decideReason(): string | null {
  return ORGANIZER_VERIFICATION_ENABLED ? null : MODERATION_DISABLED;
}

export const VERIFICATION_TRANSITIONS: ReadonlyArray<VerificationTransition> = [
  {
    from: "not_submitted",
    to: "submitted",
    allowedBy: "submitter",
    disabledReason: submitReason(),
  },
  {
    from: "submitted",
    to: "under_review",
    allowedBy: "moderator",
    disabledReason: decideReason(),
  },
  {
    from: "under_review",
    to: "confirmed",
    allowedBy: "moderator",
    disabledReason: decideReason(),
  },
  {
    from: "under_review",
    to: "rejected",
    allowedBy: "moderator",
    disabledReason: decideReason(),
  },
  {
    from: "submitted",
    to: "confirmed",
    allowedBy: "moderator",
    disabledReason: decideReason(),
  },
  {
    from: "submitted",
    to: "rejected",
    allowedBy: "moderator",
    disabledReason: decideReason(),
  },
  {
    from: "rejected",
    to: "submitted",
    allowedBy: "submitter",
    disabledReason: submitReason(),
  },
  {
    from: "expired",
    to: "submitted",
    allowedBy: "submitter",
    disabledReason: submitReason(),
  },
  {
    from: "revoked",
    to: "submitted",
    allowedBy: "submitter",
    disabledReason: submitReason(),
  },
  {
    from: "confirmed",
    to: "expired",
    allowedBy: "moderator",
    disabledReason: decideReason(),
  },
  {
    from: "confirmed",
    to: "revoked",
    allowedBy: "moderator",
    disabledReason: decideReason(),
  },
];

export function findVerificationTransition(
  from: VerificationState,
  to: VerificationState,
): VerificationTransition | null {
  return VERIFICATION_TRANSITIONS.find((t) => t.from === from && t.to === to) ?? null;
}

export function canSubmitVerification(role: OrganizerRole): boolean {
  return canRequestVerification(role);
}

/**
 * Reviewer audit entry shape. Append-only. Organizers can see outcome/reason
 * for their own organiser; reviewer identity is never exposed to organizers.
 */
export interface VerificationAuditEntry {
  readonly organizerId: string;
  readonly from: VerificationState;
  readonly to: VerificationState;
  readonly reason: string;
  readonly evidenceCategories: ReadonlyArray<VerificationEvidenceCategory>;
  readonly createdAt: string;
}

export class VerificationValidationError extends Error {
  constructor() {
    super("Invalid verification request. Check the highlighted fields and try again.");
    this.name = "VerificationValidationError";
  }
}
