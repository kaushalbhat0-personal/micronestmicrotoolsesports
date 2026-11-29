// Organizer workspace boundary copy (P9 + P27.1). Imported by the gated server
// actions AND by client components. Lives outside actions.ts because
// "use server" modules may only export async functions.

export interface OrganizerWorkspaceActionState {
  ok: boolean;
  message: string;
  /** Optional next-step href after a successful write (presentation only). */
  nextHref?: string | undefined;
}

/** Broad tournament / profile-update gate copy (still disabled in P27.1). */
export const ORGANIZER_WORKSPACE_DISABLED_MESSAGE =
  "Tournament management is not available in this milestone. Organiser creation works; publishing stays under moderator review later. Nothing was saved.";

export const ORGANIZER_CREATE_SUCCESS_MESSAGE =
  "Organiser created. You are the owner of this workspace.";

export const ORGANIZER_VERIFICATION_REQUEST_SUCCESS_MESSAGE =
  "Verification requested. Copy your reference and submit evidence in the configured Discord channel. Approval is manual and not guaranteed.";
