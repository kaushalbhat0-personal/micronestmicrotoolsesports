/**
 * P22 launch visibility switches.
 * Flip these to re-enable deferred public surfaces without deleting modules.
 * Server-authoritative product policy — not client-controllable privileges.
 */

/** When false, organizations & brands are hidden from public discovery UI. */
export const PUBLIC_ORG_BRAND_DISCOVERY_ENABLED = false;

export type SignupIntent = "player" | "organiser";

export const SIGNUP_INTENTS = ["player", "organiser"] as const;

export function parseSignupIntent(raw: string | null | undefined): SignupIntent | null {
  if (raw === "player" || raw === "organiser") {
    return raw;
  }
  return null;
}

/** Post-auth destinations by launch intent (UX routing only — not authorization). */
export function signupNextForIntent(intent: SignupIntent): "/onboarding/profile" | "/onboarding/organiser" {
  return intent === "organiser" ? "/onboarding/organiser" : "/onboarding/profile";
}
