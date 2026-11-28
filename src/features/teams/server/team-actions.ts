// Teams server actions (P14-D3) — validate + call gated writer.
// "use server" files may only export async functions.
"use server";

import { UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import {
  WORKSPACE_DISABLED_MESSAGE,
  WorkspaceDisabledError,
  WorkspaceOperationError,
  WorkspaceValidationError,
  type WorkspaceActionState,
} from "@/features/teams/domain/workspace";
import {
  parseCreateTeamForm,
  parseUpdateTeamSettingsForm,
} from "@/features/teams/server/form-parsers";
import {
  addTeamRosterMemberOp,
  createTeamOp,
  searchFragixPlayersForRosterOp,
  updateTeamSettingsOp,
} from "@/features/teams/server/workspace-writer";
import type { RosterPlayerSearchHit } from "@/features/teams/domain/workspace";
import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";

export async function createTeamAction(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) {
    return { ok: false, message: new UnauthenticatedError().message };
  }

  const record: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    record[key] = value;
  }
  const parsed = parseCreateTeamForm(record);
  if (!parsed.ok || parsed.value === undefined) {
    return { ok: false, message: parsed.message ?? "Check the highlighted fields and try again." };
  }

  try {
    const created = await createTeamOp(client, parsed.value);
    revalidatePath("/workspace/teams");
    revalidatePath(`/workspace/teams/${created.id}`);
    revalidatePath(`/workspace/teams/${created.id}/roster`);
    revalidatePath(`/teams/${created.slug}`);
    return {
      ok: true,
      message: "Team created. Next: add FRAGIX players to your roster.",
      nextHref: `/workspace/teams/${created.id}/roster`,
    };
  } catch (error) {
    if (error instanceof WorkspaceDisabledError) {
      return { ok: false, message: WORKSPACE_DISABLED_MESSAGE };
    }
    if (error instanceof WorkspaceValidationError) {
      return { ok: false, message: "Check the highlighted fields and try again." };
    }
    if (error instanceof WorkspaceOperationError) {
      return { ok: false, message: "Could not save team changes. Please retry." };
    }
    return { ok: false, message: "Could not save team changes. Please retry." };
  }
}

export async function updateTeamSettingsAction(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) {
    return { ok: false, message: new UnauthenticatedError().message };
  }

  const rawId = formData.get("team_id");
  if (typeof rawId !== "string" || rawId.trim() === "") {
    return { ok: false, message: "Missing team reference. Please retry." };
  }
  const record: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    record[key] = value;
  }
  const parsed = parseUpdateTeamSettingsForm(rawId, record);
  if (!parsed.ok || parsed.value === undefined) {
    return { ok: false, message: parsed.message ?? "Check the highlighted fields and try again." };
  }

  try {
    await updateTeamSettingsOp(client, parsed.value);
    return { ok: true, message: "Settings saved." };
  } catch (error) {
    if (error instanceof WorkspaceDisabledError) {
      return { ok: false, message: WORKSPACE_DISABLED_MESSAGE };
    }
    if (error instanceof WorkspaceValidationError) {
      return { ok: false, message: "Check the highlighted fields and try again." };
    }
    if (error instanceof WorkspaceOperationError) {
      return { ok: false, message: "Could not save team changes. Please retry." };
    }
    return { ok: false, message: "Could not save team changes. Please retry." };
  }
}

export async function searchRosterPlayersAction(
  query: string,
): Promise<{ ok: boolean; hits: RosterPlayerSearchHit[]; message: string }> {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) {
    return { ok: false, hits: [], message: new UnauthenticatedError().message };
  }
  try {
    const hits = await searchFragixPlayersForRosterOp(client, query);
    return {
      ok: true,
      hits,
      message:
        hits.length === 0
          ? "No FRAGIX players matched. They need a player account before joining a roster."
          : "",
    };
  } catch (error) {
    if (error instanceof WorkspaceDisabledError) {
      return { ok: false, hits: [], message: WORKSPACE_DISABLED_MESSAGE };
    }
    if (error instanceof WorkspaceValidationError) {
      return { ok: false, hits: [], message: "Enter at least 2 characters of a handle." };
    }
    return { ok: false, hits: [], message: "Could not search players. Please retry." };
  }
}

export async function addTeamRosterMemberAction(
  _prev: WorkspaceActionState,
  formData: FormData,
): Promise<WorkspaceActionState> {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) {
    return { ok: false, message: new UnauthenticatedError().message };
  }

  const teamId = formData.get("team_id");
  const memberUserId = formData.get("member_user_id");
  const role = formData.get("role");
  const gameRoleRaw = formData.get("game_role");
  const gameRole =
    typeof gameRoleRaw === "string" && gameRoleRaw.trim() !== "" ? gameRoleRaw.trim() : null;

  try {
    await addTeamRosterMemberOp(client, {
      teamId: typeof teamId === "string" ? teamId : "",
      memberUserId: typeof memberUserId === "string" ? memberUserId : "",
      role: typeof role === "string" && role.trim() !== "" ? role : "player",
      gameRole,
    });
    if (typeof teamId === "string") {
      revalidatePath(`/workspace/teams/${teamId}/roster`);
      revalidatePath(`/workspace/teams/${teamId}`);
    }
    return { ok: true, message: "Player added to roster." };
  } catch (error) {
    if (error instanceof WorkspaceDisabledError) {
      return { ok: false, message: WORKSPACE_DISABLED_MESSAGE };
    }
    if (error instanceof WorkspaceValidationError) {
      return {
        ok: false,
        message:
          "Could not add that player. They need an active FRAGIX player profile, and cannot already be on this roster.",
      };
    }
    if (error instanceof WorkspaceOperationError) {
      return { ok: false, message: "Could not update roster. Please retry." };
    }
    return { ok: false, message: "Could not update roster. Please retry." };
  }
}
