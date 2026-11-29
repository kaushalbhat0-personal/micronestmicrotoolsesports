// Organiser verification domain (Discord evidence + Control Center review).
// Narrow feature flag — independent of tournament writes / MODERATION_WRITES.

import type { OrganizerRole } from "./permissions";
import {
  ORGANIZER_TRUST_STATES,
  type OrganizerTrustState,
  organizerTrustLabel,
} from "./trust";

/**
 * Narrow enablement for organiser verification request + Super Admin decide.
 * Does NOT enable ORGANIZER_WRITES_ENABLED or tournament publishing.
 */
export const ORGANIZER_VERIFICATION_ENABLED: boolean = true;

export const VERIFICATION_SUBMITTER_ROLES = ["owner", "admin"] as const;
export type VerificationSubmitterRole = (typeof VERIFICATION_SUBMITTER_ROLES)[number];

export const VERIFICATION_CASE_STATUSES = [
  "submitted",
  "under_review",
  "confirmed",
  "rejected",
  "expired",
  "revoked",
] as const;

export type VerificationCaseStatus = (typeof VERIFICATION_CASE_STATUSES)[number];

export const VERIFICATION_DECISIONS = [
  "under_review",
  "approve",
  "reject",
  "revoke",
] as const;

export type VerificationDecision = (typeof VERIFICATION_DECISIONS)[number];

export type OrganizerVerificationStatusView = {
  readonly organizerId: string;
  readonly trustState: OrganizerTrustState;
  readonly caseId: string | null;
  readonly publicReference: string | null;
  readonly caseStatus: VerificationCaseStatus | null;
  readonly submittedAt: string | null;
  readonly decidedAt: string | null;
  readonly decisionReason: string | null;
  readonly canRequest: boolean;
};

export type OrganizerVerificationQueueItem = {
  readonly caseId: string;
  readonly organizerId: string;
  readonly organizerSlug: string;
  readonly organizerName: string;
  readonly publicReference: string;
  readonly status: VerificationCaseStatus;
  readonly submittedBy: string | null;
  readonly submittedAt: string;
  readonly discordEvidenceRef: string | null;
  readonly trustState: OrganizerTrustState;
};

export type OrganizerVerificationDecisionRow = {
  readonly id: string;
  readonly caseId: string;
  readonly organizerId: string;
  readonly actorId: string;
  readonly fromStatus: string;
  readonly toStatus: string;
  readonly reason: string | null;
  readonly discordEvidenceRef: string | null;
  readonly createdAt: string;
};

export function isVerificationCaseStatus(value: unknown): value is VerificationCaseStatus {
  return (
    typeof value === "string" &&
    (VERIFICATION_CASE_STATUSES as ReadonlyArray<string>).includes(value)
  );
}

export function isVerificationDecision(value: unknown): value is VerificationDecision {
  return (
    typeof value === "string" && (VERIFICATION_DECISIONS as ReadonlyArray<string>).includes(value)
  );
}

export function canRequestVerification(role: OrganizerRole): boolean {
  if (!ORGANIZER_VERIFICATION_ENABLED) {
    return false;
  }
  return role === "owner" || role === "admin";
}

/** User-facing status for workspace (maps trust vocabulary). */
export function verificationUxLabel(trust: OrganizerTrustState): string {
  switch (trust) {
    case "not_submitted":
      return "Unverified";
    case "submitted":
    case "under_review":
      return "Pending Review";
    case "confirmed":
      return "Verified";
    case "rejected":
      return "Rejected";
    case "revoked":
      return "Revoked";
    case "expired":
      return "Expired";
    default: {
      const _exhaustive: never = trust;
      return organizerTrustLabel(_exhaustive);
    }
  }
}

export function isRetryableTrustState(trust: OrganizerTrustState): boolean {
  return (
    trust === "not_submitted" ||
    trust === "rejected" ||
    trust === "expired" ||
    trust === "revoked"
  );
}

export function assertKnownTrustState(value: unknown): OrganizerTrustState {
  if (
    typeof value === "string" &&
    (ORGANIZER_TRUST_STATES as ReadonlyArray<string>).includes(value)
  ) {
    return value as OrganizerTrustState;
  }
  throw new OrganizerVerificationOperationError();
}

export class OrganizerVerificationDisabledError extends Error {
  constructor() {
    super("Organiser verification is disabled.");
    this.name = "OrganizerVerificationDisabledError";
  }
}

export class OrganizerVerificationForbiddenError extends Error {
  constructor() {
    super("You are not allowed to manage verification for this organiser.");
    this.name = "OrganizerVerificationForbiddenError";
  }
}

export class OrganizerVerificationValidationError extends Error {
  constructor(message = "Invalid verification request. Check the fields and try again.") {
    super(message);
    this.name = "OrganizerVerificationValidationError";
  }
}

export class OrganizerVerificationOperationError extends Error {
  constructor(message = "Could not complete the verification action. Please retry.") {
    super(message);
    this.name = "OrganizerVerificationOperationError";
  }
}

export class OrganizerVerificationDuplicateError extends Error {
  constructor() {
    super("A verification request is already pending review for this organiser.");
    this.name = "OrganizerVerificationDuplicateError";
  }
}
