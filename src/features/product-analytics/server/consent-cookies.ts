import { cookies } from "next/headers";
import {
  ANON_ID_COOKIE,
  CONSENT_COOKIE,
  SESSION_ID_COOKIE,
} from "../domain/taxonomy";

export type CookieConsentStatus = "accepted" | "declined" | "unknown";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 400; // ~13 months preference

function baseCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

export async function readAnalyticsConsentFromCookies(): Promise<{
  status: CookieConsentStatus;
  anonId: string | null;
  sessionId: string | null;
}> {
  const jar = await cookies();
  const raw = jar.get(CONSENT_COOKIE)?.value;
  const status: CookieConsentStatus =
    raw === "accepted" ? "accepted" : raw === "declined" ? "declined" : "unknown";
  return {
    status,
    anonId: jar.get(ANON_ID_COOKIE)?.value ?? null,
    sessionId: jar.get(SESSION_ID_COOKIE)?.value ?? null,
  };
}

export async function writeAcceptedConsentCookies(input: {
  anonId: string;
  sessionId: string;
}): Promise<void> {
  const jar = await cookies();
  jar.set(CONSENT_COOKIE, "accepted", baseCookieOptions(COOKIE_MAX_AGE_SECONDS));
  jar.set(ANON_ID_COOKIE, input.anonId, baseCookieOptions(COOKIE_MAX_AGE_SECONDS));
  jar.set(SESSION_ID_COOKIE, input.sessionId, baseCookieOptions(COOKIE_MAX_AGE_SECONDS));
}

export async function writeDeclinedConsentCookies(): Promise<void> {
  const jar = await cookies();
  jar.set(CONSENT_COOKIE, "declined", baseCookieOptions(COOKIE_MAX_AGE_SECONDS));
  jar.delete(ANON_ID_COOKIE);
  jar.delete(SESSION_ID_COOKIE);
}

export function isUuid(value: string | null | undefined): value is string {
  if (!value) {
    return false;
  }
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}
