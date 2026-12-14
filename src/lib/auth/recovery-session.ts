// Session-bound recovery gate (P29.1).
// Ordinary password sessions cannot enter the set-password flow.
// Identity comes from getUser(); AMR is read from verified claims.

import { cookies } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import {
  authenticationMethodsFromClaims,
  isPasswordOnlySession,
  isRecoveryAuthentication,
  parseRecoveryGateUserId,
  RECOVERY_GATE_COOKIE,
} from "@/lib/auth/recovery";

export type PasswordRecoveryState =
  | { kind: "ready"; userId: string }
  | { kind: "signed-in" }
  | { kind: "invalid" };

export async function resolvePasswordRecoveryState(): Promise<PasswordRecoveryState> {
  const cookieStore = await cookies();
  const gateUserId = parseRecoveryGateUserId(
    cookieStore.get(RECOVERY_GATE_COOKIE)?.value,
  );
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  if (!user) {
    return { kind: "invalid" };
  }

  if (!gateUserId || gateUserId !== user.id) {
    return { kind: "signed-in" };
  }

  const claimsResult = await client.auth.getClaims();
  const methods = authenticationMethodsFromClaims(claimsResult.data?.claims.amr);
  if (isPasswordOnlySession(methods)) {
    return { kind: "signed-in" };
  }
  if (methods.length > 0 && !isRecoveryAuthentication(methods)) {
    return { kind: "signed-in" };
  }

  return { kind: "ready", userId: user.id };
}

export async function requirePasswordRecoverySession(): Promise<
  | { ok: true; userId: string }
  | { ok: false; message: string }
> {
  const state = await resolvePasswordRecoveryState();
  if (state.kind === "ready") {
    return { ok: true, userId: state.userId };
  }
  return {
    ok: false,
    message:
      "This reset link is invalid or has expired. Request a new password reset.",
  };
}
