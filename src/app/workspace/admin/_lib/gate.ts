import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ForbiddenSuperAdminError,
  UnauthenticatedError,
  requireSuperAdmin,
  type SuperAdminContext,
} from "@/lib/auth/require-super-admin";
import { createClient } from "@/lib/supabase/server";

export type AdminGateResult =
  | { status: "ok"; client: SupabaseClient; ctx: SuperAdminContext }
  | { status: "unauthenticated" }
  | { status: "forbidden" };

export async function gateAdminPage(): Promise<AdminGateResult> {
  const client = await createClient();
  try {
    const ctx = await requireSuperAdmin(client);
    return { status: "ok", client, ctx };
  } catch (error) {
    if (error instanceof UnauthenticatedError) {
      return { status: "unauthenticated" };
    }
    if (error instanceof ForbiddenSuperAdminError) {
      return { status: "forbidden" };
    }
    throw error;
  }
}
