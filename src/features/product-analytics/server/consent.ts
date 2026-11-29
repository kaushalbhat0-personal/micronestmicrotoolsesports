import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import {
  isUuid,
  readAnalyticsConsentFromCookies,
  writeAcceptedConsentCookies,
  writeDeclinedConsentCookies,
} from "./consent-cookies";
import { newAnalyticsUuid, recordProductEventSafe } from "./record-event";

export type AnalyticsPreference = "accepted" | "declined" | "unknown";

export async function getAnalyticsPreference(
  sessionClient?: SupabaseClient | null,
): Promise<AnalyticsPreference> {
  const cookie = await readAnalyticsConsentFromCookies();
  if (sessionClient) {
    const {
      data: { user },
    } = await sessionClient.auth.getUser();
    if (user) {
      const { data } = await sessionClient
        .from("analytics_consent")
        .select("status")
        .eq("user_id", user.id)
        .maybeSingle();
      if (data?.status === "accepted" || data?.status === "declined") {
        return data.status;
      }
    }
  }
  return cookie.status;
}

export async function setAnalyticsPreference(status: "accepted" | "declined"): Promise<{
  ok: boolean;
  message: string;
}> {
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();

  if (status === "accepted") {
    const existing = await readAnalyticsConsentFromCookies();
    const anonId = isUuid(existing.anonId) ? existing.anonId : newAnalyticsUuid();
    const sessionId = isUuid(existing.sessionId) ? existing.sessionId : newAnalyticsUuid();
    await writeAcceptedConsentCookies({ anonId, sessionId });

    if (user) {
      const { error } = await client.rpc("set_analytics_consent", { p_status: "accepted" });
      if (error) {
        // Cookie preference still applied for this browser.
        return {
          ok: true,
          message:
            "Analytics preference saved for this browser. Account sync may require signing in again after migration.",
        };
      }
    }

    await recordProductEventSafe({
      eventName: "analytics_consent_accepted",
      sessionClient: client,
      userId: user?.id ?? null,
      idempotencyKey: newAnalyticsUuid(),
    });

    return { ok: true, message: "Optional analytics enabled." };
  }

  await writeDeclinedConsentCookies();
  if (user) {
    await client.rpc("set_analytics_consent", { p_status: "declined" });
  }

  // Do not record decline as a product journey event that requires consent —
  // consent decline itself is allowed once to measure preference (explicit).
  // Actually taxonomy includes analytics_consent_declined but recording after
  // decline would fail consent check. Skip event on decline (documented).
  return { ok: true, message: "Optional analytics disabled." };
}
