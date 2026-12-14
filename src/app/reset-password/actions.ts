"use server";

// Recovery password update (P29.1).
// Requires a recovery-gated session. Never accepts a user id from the client.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  RECOVERY_GATE_COOKIE,
  RECOVERY_NEXT_PATH,
  RECOVERY_UPDATED_QUERY,
  recoveryPasswordSchema,
  type RecoveryActionState,
} from "@/lib/auth/recovery";
import { requirePasswordRecoverySession } from "@/lib/auth/recovery-session";

export async function updateRecoveredPasswordAction(
  _previous: RecoveryActionState,
  formData: FormData,
): Promise<RecoveryActionState> {
  const parsed = recoveryPasswordSchema.safeParse({
    password: String(formData.get("password") ?? ""),
    confirmPassword: String(formData.get("confirm_password") ?? ""),
  });
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      message: first?.message ?? "Check the new password and try again.",
    };
  }

  const gate = await requirePasswordRecoverySession();
  if (!gate.ok) {
    return { ok: false, message: gate.message };
  }

  const client = await createClient();
  const { error } = await client.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes("password")) {
      return {
        ok: false,
        message: "Password does not meet requirements. Use at least 8 characters.",
      };
    }
    return {
      ok: false,
      message: "Could not update the password. Request a new reset link and try again.",
    };
  }

  const cookieStore = await cookies();
  cookieStore.delete(RECOVERY_GATE_COOKIE);
  await client.auth.signOut();
  redirect(`${RECOVERY_NEXT_PATH}?${RECOVERY_UPDATED_QUERY}=1`);
}
