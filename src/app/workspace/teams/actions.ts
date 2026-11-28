// Workspace route re-exports (P14-D3 / P22). Only async server actions here.
"use server";

import type { WorkspaceActionState } from "@/features/teams/domain/workspace";
import type { RosterPlayerSearchHit } from "@/features/teams/domain/workspace";
import {
  addTeamRosterMemberAction as addTeamRosterMemberActionImpl,
  createTeamAction as createTeamActionImpl,
  searchRosterPlayersAction as searchRosterPlayersActionImpl,
  updateTeamSettingsAction as updateTeamSettingsActionImpl,
} from "@/features/teams/server/team-actions";

export async function createTeamAction(
  prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  return createTeamActionImpl(prev, formData);
}

export async function updateTeamSettingsAction(
  prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  return updateTeamSettingsActionImpl(prev, formData);
}

export async function searchRosterPlayersAction(
  query: string,
): Promise<{ ok: boolean; hits: RosterPlayerSearchHit[]; message: string }> {
  return searchRosterPlayersActionImpl(query);
}

export async function addTeamRosterMemberAction(
  prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  return addTeamRosterMemberActionImpl(prev, formData);
}
