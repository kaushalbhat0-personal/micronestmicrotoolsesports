// Password-recovery contracts (P29.1).
// Shared by the request form, callback, reset page, and server action.
// Recovery tokens never belong in this module.

import type { Route } from "next";
import { z } from "zod";
import { PASSWORD_MIN_LENGTH, validatePassword } from "@/lib/auth/validation";

export const RECOVERY_NEXT_PATH = "/reset-password" as Route;
export const RECOVERY_GATE_COOKIE = "fragix_pw_recovery";
export const RECOVERY_GATE_MAX_AGE_SECONDS = 60 * 60;
export const RECOVERY_UPDATED_QUERY = "updated";
export const RECOVERY_ERROR_QUERY = "error";
export const RECOVERY_LINK_ERROR = "link-expired";

const USER_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const recoveryPasswordSchema = z
  .object({
    password: z.string(),
    confirmPassword: z.string(),
  })
  .superRefine((value, ctx) => {
    const passwordCheck = validatePassword(value.password);
    if (!passwordCheck.ok) {
      ctx.addIssue({
        code: "custom",
        path: ["password"],
        message: passwordCheck.message,
      });
    }
    if (value.password !== value.confirmPassword) {
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match. Re-enter both fields.",
      });
    }
  });

export type RecoveryPasswordInput = z.infer<typeof recoveryPasswordSchema>;

export interface RecoveryActionState {
  ok: boolean;
  message: string;
}

export function isRecoveryNextPath(path: string): boolean {
  return path === RECOVERY_NEXT_PATH;
}

export function recoveryCallbackUrl(origin: string): string | null {
  try {
    const url = new URL(origin);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    const callback = new URL("/auth/callback", url.origin);
    callback.searchParams.set("next", RECOVERY_NEXT_PATH);
    return callback.toString();
  } catch {
    return null;
  }
}

export function parseRecoveryGateUserId(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  return USER_ID_PATTERN.test(trimmed) ? trimmed : null;
}

export function recoveryGateCookieOptions(): {
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: "/";
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: RECOVERY_GATE_MAX_AGE_SECONDS,
  };
}

export function authenticationMethodsFromClaims(amr: unknown): string[] {
  if (!Array.isArray(amr)) return [];
  const methods: string[] = [];
  for (const entry of amr) {
    if (typeof entry === "string" && entry.trim().length > 0) {
      methods.push(entry.trim().toLowerCase());
      continue;
    }
    if (
      entry !== null &&
      typeof entry === "object" &&
      "method" in entry &&
      typeof entry.method === "string" &&
      entry.method.trim().length > 0
    ) {
      methods.push(entry.method.trim().toLowerCase());
    }
  }
  return methods;
}

export function isPasswordOnlySession(methods: readonly string[]): boolean {
  if (methods.length === 0) return false;
  const set = new Set(methods);
  return set.has("password") && !set.has("recovery") && !set.has("otp");
}

export function isRecoveryAuthentication(methods: readonly string[]): boolean {
  const set = new Set(methods);
  if (set.has("recovery")) return true;
  if (set.has("otp") && !set.has("password")) return true;
  return false;
}

export function recoveryPasswordHint(): string {
  return `Use at least ${PASSWORD_MIN_LENGTH} characters. A mix of letters and numbers is recommended.`;
}
