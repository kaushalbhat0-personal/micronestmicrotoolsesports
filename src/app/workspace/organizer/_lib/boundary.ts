// Organizer workspace boundary copy (P9 + P27.1). Imported by the gated server
// actions AND by client components. Lives outside actions.ts because
// "use server" modules may only export async functions.

export interface OrganizerWorkspaceActionState {
  ok: boolean;
  message: string;
  /** Optional next-step href after a successful write (presentation only). */
  nextHref?: string | undefined;
}

/** Broad tournament / profile-update gate copy (ORGANIZER_WRITES_ENABLED stays false). */
export const ORGANIZER_WORKSPACE_DISABLED_MESSAGE =
  "Broad organiser writes are disabled. Use moderated tournament publishing where available. Nothing was saved.";

export const ORGANIZER_CREATE_SUCCESS_MESSAGE =
  "Organiser created. You are the owner of this workspace.";

export const ORGANIZER_VERIFICATION_REQUEST_SUCCESS_MESSAGE =
  "Verification requested. Copy your reference and submit evidence in the configured Discord channel. Approval is manual and not guaranteed.";

export const TOURNAMENT_DRAFT_CREATE_SUCCESS_MESSAGE =
  "Draft saved. Review the listing, then submit it for moderator approval when ready.";

export const TOURNAMENT_DRAFT_UPDATE_SUCCESS_MESSAGE =
  "Draft updated. Submit for review when the listing is ready.";

export const TOURNAMENT_WITHDRAWN_UPDATE_SUCCESS_MESSAGE =
  "Withdrawn listing updated. Submit for review when you want moderators to consider republishing it.";

export const TOURNAMENT_SUBMIT_SUCCESS_MESSAGE =
  "Submitted for review. Moderators will publish or return the listing with feedback.";

export const TOURNAMENT_WITHDRAW_SUCCESS_MESSAGE =
  "Tournament withdrawn. It is no longer visible in public discovery. Edit if needed, then submit for review to request republish.";
