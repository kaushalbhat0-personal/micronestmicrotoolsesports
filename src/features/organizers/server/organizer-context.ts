// Organiser authorization context (P27.1).
// Mirrors requireOrganizationContext: session → membership → trusted ids/role.
// Never trusts client-supplied role values.

import type { SupabaseClient } from "@supabase/supabase-js";
import { SuspendedError, UnauthenticatedError } from "@/features/player-profile/domain/app-user";
import { ensureAppUser } from "@/features/player-profile/server/ensure-app-user";
import {
  OrganizerDirectoryOperationError,
  OrganizerDirectoryValidationError,
} from "../domain/organizer";
import { isOrganizerRole, type OrganizerRole } from "../domain/permissions";

export interface OrganizerContext {
  readonly userId: string;
  readonly organizerId: string;
  readonly slug: string;
  readonly name: string;
  readonly role: OrganizerRole;
}

function isUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
  );
}

export function canAccessOrganizerWorkspace(role: OrganizerRole): boolean {
  return role === "owner" || role === "admin" || role === "editor";
}

/**
 * Resolve organiser membership for the authenticated session.
 * Returns null when the organiser is missing or the caller is not a member
 * (404-equivalence — no existence oracle for non-members).
 */
export async function resolveOrganizerContext(
  client: SupabaseClient,
  organizerId: unknown
): Promise<OrganizerContext | null> {
  if (!isUuid(organizerId)) {
    throw new OrganizerDirectoryValidationError();
  }

  let appUser;
  try {
    appUser = await ensureAppUser(client);
  } catch (error) {
    if (error instanceof UnauthenticatedError || error instanceof SuspendedError) {
      throw error;
    }
    throw new OrganizerDirectoryOperationError();
  }

  const { data: membershipRows, error: membershipError } = await client
    .from("organizer_members")
    .select("organizer_id,role")
    .eq("organizer_id", organizerId)
    .eq("user_id", appUser.id)
    .limit(1);
  if (membershipError) {
    throw new OrganizerDirectoryOperationError();
  }
  const membership = (membershipRows ?? [])[0] as
    | { organizer_id: unknown; role: unknown }
    | undefined;
  if (!membership || !isOrganizerRole(membership.role)) {
    return null;
  }
  if (!canAccessOrganizerWorkspace(membership.role)) {
    return null;
  }

  const { data: organizerRows, error: organizerError } = await client
    .from("organizers")
    .select("id,slug,name")
    .eq("id", organizerId)
    .limit(1);
  if (organizerError) {
    throw new OrganizerDirectoryOperationError();
  }
  const organizer = (organizerRows ?? [])[0] as
    | { id: unknown; slug: unknown; name: unknown }
    | undefined;
  if (
    !organizer ||
    !isUuid(organizer.id) ||
    typeof organizer.slug !== "string" ||
    typeof organizer.name !== "string"
  ) {
    return null;
  }

  return {
    userId: appUser.id,
    organizerId: organizer.id,
    slug: organizer.slug,
    name: organizer.name,
    role: membership.role,
  };
}

export async function requireOrganizerContext(
  client: SupabaseClient,
  organizerId: unknown
): Promise<OrganizerContext> {
  const ctx = await resolveOrganizerContext(client, organizerId);
  if (ctx === null) {
    throw new OrganizerDirectoryValidationError();
  }
  return ctx;
}
