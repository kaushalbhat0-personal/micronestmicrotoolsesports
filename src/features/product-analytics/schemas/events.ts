import { z } from "zod";
import {
  ANALYTICS_EVENT_NAMES,
  ANALYTICS_EVENT_VERSION,
  EVENT_PROPERTY_ALLOWLIST,
  FORBIDDEN_PROPERTY_KEYS,
  type AnalyticsEventName,
} from "../domain/taxonomy";

const eventNameSchema = z.enum(ANALYTICS_EVENT_NAMES);

const propertyValueSchema = z.union([
  z.string().max(64),
  z.number().finite(),
  z.boolean(),
]);

export const clientEventInputSchema = z
  .object({
    event_name: eventNameSchema,
    event_version: z.literal(ANALYTICS_EVENT_VERSION).default(ANALYTICS_EVENT_VERSION),
    occurred_at: z.string().datetime({ offset: true }).optional(),
    properties: z.record(z.string(), propertyValueSchema).default({}),
    idempotency_key: z.string().uuid().optional(),
  })
  .strict();

export type ClientEventInput = z.infer<typeof clientEventInputSchema>;

export const consentStatusSchema = z.enum(["accepted", "declined"]);

export function sanitizeEventProperties(
  eventName: AnalyticsEventName,
  raw: Record<string, unknown>,
): Record<string, string | number | boolean> {
  const allowed = new Set(EVENT_PROPERTY_ALLOWLIST[eventName]);
  const forbidden = new Set<string>(FORBIDDEN_PROPERTY_KEYS);
  const out: Record<string, string | number | boolean> = {};

  for (const [key, value] of Object.entries(raw)) {
    if (!allowed.has(key)) {
      continue;
    }
    if (forbidden.has(key.toLowerCase())) {
      continue;
    }
    if (typeof value === "string" && value.length <= 64) {
      out[key] = value;
      continue;
    }
    if (typeof value === "number" && Number.isFinite(value)) {
      out[key] = value;
      continue;
    }
    if (typeof value === "boolean") {
      out[key] = value;
    }
  }

  return out;
}

export function assertNoForbiddenProperties(raw: Record<string, unknown>): void {
  for (const key of Object.keys(raw)) {
    if ((FORBIDDEN_PROPERTY_KEYS as readonly string[]).includes(key.toLowerCase())) {
      throw new Error("Forbidden analytics property.");
    }
  }
}
