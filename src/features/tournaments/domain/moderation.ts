// P27.2 moderated tournament publishing — narrow UI/RPC path.
// Independent of ORGANIZER_WRITES_ENABLED / TOURNAMENT_WRITES_ENABLED /
// MODERATION_WRITES_ENABLED (those remain false).

import type { OrganizerTournamentLifecycle } from "@/features/organizers/domain/permissions";

/**
 * Narrow enablement for P27.2 RPC-backed tournament draft/submit/decide UI.
 * Does NOT flip the three broad write kill switches.
 */
export const TOURNAMENT_MODERATED_PUBLISHING_ENABLED: boolean = true;

export const TOURNAMENT_MODERATION_DECISIONS = [
  "publish",
  "return_to_draft",
  "republish",
  "unpublish",
] as const;

export type TournamentModerationDecision = (typeof TOURNAMENT_MODERATION_DECISIONS)[number];

export function isTournamentModerationDecision(
  value: unknown,
): value is TournamentModerationDecision {
  return (
    typeof value === "string" &&
    (TOURNAMENT_MODERATION_DECISIONS as ReadonlyArray<string>).includes(value)
  );
}

/** User-facing lifecycle labels — canonical implementation in presentation.ts. */
export {
  tournamentLifecycleLabel,
  tournamentStatusLabel,
  moderationDecisionLabel,
} from "./presentation";

export function canEditTournamentLifecycle(lifecycle: OrganizerTournamentLifecycle): boolean {
  return lifecycle === "draft" || lifecycle === "unpublished";
}

export function canSubmitTournamentLifecycle(lifecycle: OrganizerTournamentLifecycle): boolean {
  return lifecycle === "draft" || lifecycle === "unpublished";
}

export function canWithdrawTournamentLifecycle(lifecycle: OrganizerTournamentLifecycle): boolean {
  return lifecycle === "published";
}

export class TournamentModerationDisabledError extends Error {
  constructor(message = "Tournament publishing is not enabled in this environment.") {
    super(message);
    this.name = "TournamentModerationDisabledError";
  }
}

export class TournamentModerationForbiddenError extends Error {
  constructor(message = "Not allowed.") {
    super(message);
    this.name = "TournamentModerationForbiddenError";
  }
}

export class TournamentModerationValidationError extends Error {
  constructor(message = "Check the tournament details and try again.") {
    super(message);
    this.name = "TournamentModerationValidationError";
  }
}

export class TournamentModerationOperationError extends Error {
  constructor(message = "Could not complete that tournament action. Please retry.") {
    super(message);
    this.name = "TournamentModerationOperationError";
  }
}

export class TournamentModerationVerificationRequiredError extends Error {
  constructor(
    message = "Verify your organiser before creating or submitting tournaments.",
  ) {
    super(message);
    this.name = "TournamentModerationVerificationRequiredError";
  }
}

export type TournamentModerationDecisionRow = {
  readonly id: string;
  readonly tournamentId: string;
  readonly decision: string;
  readonly fromLifecycle: string;
  readonly toLifecycle: string;
  readonly reason: string;
  readonly createdAt: string;
  readonly reviewerId: string | null;
};

export type SubmittedTournamentQueueItem = {
  readonly id: string;
  readonly slug: string;
  readonly title: string;
  readonly organizerId: string | null;
  readonly organizerName: string;
  readonly organizerSlug: string | null;
  readonly lifecycle: OrganizerTournamentLifecycle;
  readonly gameKey: string;
  readonly regionCode: string;
  readonly format: string;
  readonly timezone: string;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly entryFeeMinor: number | null;
  readonly prizePoolMinor: number | null;
  readonly currency: string | null;
  readonly description: string | null;
  readonly contactInstructions: string | null;
  readonly registrationUrl: string | null;
  readonly submissionVersion: number;
  readonly updatedAt: string;
};

export function latestReturnToDraftReason(
  decisions: TournamentModerationDecisionRow[],
): string | null {
  const hit = decisions.find((d) => d.decision === "return_to_draft");
  return hit !== undefined && hit.reason.trim().length > 0 ? hit.reason : null;
}
