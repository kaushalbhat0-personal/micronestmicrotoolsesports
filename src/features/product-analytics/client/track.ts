"use client";

import type { AnalyticsEventName } from "../domain/taxonomy";
import { ANALYTICS_EVENT_VERSION } from "../domain/taxonomy";

/**
 * Best-effort client beacon. Never throws into product UI.
 * Server enforces consent, allowlists, and identity.
 */
export async function trackProductEvent(input: {
  eventName: AnalyticsEventName;
  properties?: Record<string, string | number | boolean>;
  idempotencyKey?: string;
}): Promise<void> {
  try {
    await fetch("/api/analytics/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        event_name: input.eventName,
        event_version: ANALYTICS_EVENT_VERSION,
        properties: input.properties ?? {},
        ...(input.idempotencyKey ? { idempotency_key: input.idempotencyKey } : {}),
      }),
      credentials: "same-origin",
      keepalive: true,
    });
  } catch {
    // Ignore network / blocked analytics.
  }
}
