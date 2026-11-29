import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/server/supabase-admin";
import {
  ANALYTICS_EVENT_VERSION,
  ANALYTICS_RATE_LIMIT,
  type AnalyticsEventName,
} from "../domain/taxonomy";
import {
  assertNoForbiddenProperties,
  sanitizeEventProperties,
} from "../schemas/events";
import {
  isUuid,
  readAnalyticsConsentFromCookies,
  type CookieConsentStatus,
} from "./consent-cookies";

export type RecordEventResult =
  | { ok: true; id: string | null; duplicate?: boolean }
  | { ok: false; reason: "no_consent" | "invalid" | "rate_limited" | "unavailable" };

async function readAuthenticatedConsent(
  sessionClient: SupabaseClient | null,
  userId: string | null,
): Promise<"accepted" | "declined" | null> {
  if (!sessionClient || !userId) {
    return null;
  }
  const { data, error } = await sessionClient
    .from("analytics_consent")
    .select("status")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) {
    return null;
  }
  return data.status === "accepted" || data.status === "declined" ? data.status : null;
}

function resolveConsent(input: {
  cookieStatus: CookieConsentStatus;
  dbStatus: "accepted" | "declined" | null;
}): boolean {
  // Authenticated DB preference wins when present.
  if (input.dbStatus === "accepted") {
    return true;
  }
  if (input.dbStatus === "declined") {
    return false;
  }
  return input.cookieStatus === "accepted";
}

function clampOccurredAt(iso: string | undefined): string {
  const now = Date.now();
  if (!iso) {
    return new Date(now).toISOString();
  }
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) {
    return new Date(now).toISOString();
  }
  if (parsed > now + 5 * 60_000) {
    return new Date(now).toISOString();
  }
  if (parsed < now - 24 * 60 * 60_000) {
    return new Date(now).toISOString();
  }
  return new Date(parsed).toISOString();
}

/**
 * Record a product event after consent enforcement.
 * Identity is never trusted from the client: actor comes from verified session only.
 */
export async function recordProductEvent(input: {
  eventName: AnalyticsEventName;
  properties?: Record<string, unknown>;
  occurredAtIso?: string | undefined;
  idempotencyKey?: string | undefined;
  sessionClient?: SupabaseClient | null;
  userId?: string | null;
}): Promise<RecordEventResult> {
  const cookie = await readAnalyticsConsentFromCookies();
  const userId = input.userId ?? null;
  const dbStatus = await readAuthenticatedConsent(input.sessionClient ?? null, userId);

  if (!resolveConsent({ cookieStatus: cookie.status, dbStatus })) {
    return { ok: false, reason: "no_consent" };
  }

  const props = sanitizeEventProperties(input.eventName, input.properties ?? {});
  try {
    assertNoForbiddenProperties(input.properties ?? {});
  } catch {
    return { ok: false, reason: "invalid" };
  }

  let anonId = isUuid(cookie.anonId) ? cookie.anonId : null;
  let sessionId = isUuid(cookie.sessionId) ? cookie.sessionId : null;

  // Authenticated consented users may omit anon cookie; mint ephemeral ids for storage constraint.
  if (!userId && !anonId) {
    return { ok: false, reason: "no_consent" };
  }
  if (userId && !anonId) {
    anonId = null;
  }
  if (!sessionId) {
    sessionId = null;
  }

  const bucketKey = userId ? `user:${userId}` : `anon:${anonId}`;

  try {
    const admin = createAdminClient();
    const { error: rateError } = await admin.rpc("assert_analytics_rate_limit", {
      p_bucket_key: bucketKey,
      p_limit: ANALYTICS_RATE_LIMIT.limit,
      p_window_seconds: ANALYTICS_RATE_LIMIT.windowSeconds,
    });
    if (rateError) {
      return { ok: false, reason: "rate_limited" };
    }

    const { data, error } = await admin.rpc("record_analytics_event", {
      p_event_name: input.eventName,
      p_event_version: ANALYTICS_EVENT_VERSION,
      p_occurred_at: clampOccurredAt(input.occurredAtIso),
      p_actor_user_id: userId,
      p_anon_id: anonId,
      p_session_id: sessionId,
      p_properties: props,
      p_idempotency_key: input.idempotencyKey ?? null,
    });

    if (error) {
      const msg = error.message?.toLowerCase() ?? "";
      if (msg.includes("not allowed") || msg.includes("invalid") || msg.includes("forbidden")) {
        return { ok: false, reason: "invalid" };
      }
      return { ok: false, reason: "unavailable" };
    }

    return { ok: true, id: typeof data === "string" ? data : null };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

/** Fire-and-forget helper for server actions (never throws into product flows). */
export async function recordProductEventSafe(
  input: Parameters<typeof recordProductEvent>[0],
): Promise<void> {
  try {
    await recordProductEvent(input);
  } catch {
    // Product flows must not fail because analytics is unavailable.
  }
}

export function newAnalyticsUuid(): string {
  return randomUUID();
}
