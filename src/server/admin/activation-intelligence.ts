// P26 event-based activation metrics for Growth & Operations.
// Separate from P25 DB-derived cumulative metrics. Super-admin gated.

import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import {
  conversionPercent,
  parseGrowthWindow,
  windowStartIso,
  type GrowthWindow,
} from "@/server/admin/growth-math";
import { createAdminClient } from "@/server/supabase-admin";
import type { AnalyticsEventName } from "@/features/product-analytics/domain/taxonomy";
import { ANALYTICS_RETENTION_DAYS_PROPOSED } from "@/features/product-analytics/domain/taxonomy";

export interface ActivationCount {
  eventName: AnalyticsEventName;
  label: string;
  count: number | null;
  error?: string | undefined;
  available: boolean;
  unavailableReason?: string | undefined;
}

export interface ActivationConversion {
  id: string;
  label: string;
  numerator: number | null;
  denominator: number | null;
  percent: number | null;
  definition: string;
  available: boolean;
  unavailableReason?: string | undefined;
}

export interface ActivationIntelligenceReport {
  window: GrowthWindow;
  windowStartIso: string | null;
  generatedAtIso: string;
  measurementNote: string;
  retentionDaysProposed: number;
  events: ActivationCount[];
  conversions: ActivationConversion[];
  consentAcceptedEvents: number | null;
  limitations: ReadonlyArray<string>;
}

const TRACKED: Array<{ name: AnalyticsEventName; label: string }> = [
  { name: "registration_started", label: "Registration started" },
  { name: "registration_completed", label: "Registration completed" },
  { name: "player_onboarding_started", label: "Player onboarding started" },
  { name: "player_onboarding_completed", label: "Player onboarding completed" },
  { name: "player_profile_completed", label: "Player profile completed" },
  { name: "discovery_consent_enabled", label: "Discovery consent enabled" },
  { name: "discovery_consent_disabled", label: "Discovery consent disabled" },
  { name: "organiser_onboarding_started", label: "Organiser onboarding started" },
  { name: "organiser_workspace_viewed", label: "Organiser workspace viewed" },
  { name: "tournament_directory_viewed", label: "Tournament directory viewed" },
  { name: "tournament_detail_viewed", label: "Tournament detail viewed" },
  { name: "tool_opened", label: "Tool opened" },
  { name: "tool_completed", label: "Tool completed" },
  { name: "profile_share_link_copied", label: "Profile link copied" },
  { name: "profile_card_png_exported", label: "Player card PNG exported" },
];

async function countEvent(
  admin: ReturnType<typeof createAdminClient>,
  eventName: string,
  sinceIso: string | null,
): Promise<{ count: number | null; error?: string }> {
  try {
    let query = admin
      .from("analytics_events")
      .select("id", { count: "exact", head: true })
      .eq("event_name", eventName);
    if (sinceIso) {
      query = query.gte("occurred_at", sinceIso);
    }
    const { count, error } = await query;
    if (error) {
      return { count: null, error: "Unavailable" };
    }
    return { count: count ?? 0 };
  } catch {
    return { count: null, error: "Unavailable" };
  }
}

export async function getActivationIntelligence(
  sessionClient: SupabaseClient,
  windowRaw: string | undefined,
): Promise<ActivationIntelligenceReport> {
  await requireSuperAdmin(sessionClient);
  const window = parseGrowthWindow(windowRaw);
  const since = windowStartIso(window);
  const admin = createAdminClient();

  const events: ActivationCount[] = [];
  const byName = new Map<string, number | null>();

  for (const item of TRACKED) {
    const result = await countEvent(admin, item.name, since);
    byName.set(item.name, result.count);
    events.push({
      eventName: item.name,
      label: item.label,
      count: result.count,
      error: result.error,
      available: result.error === undefined,
      unavailableReason:
        result.error !== undefined
          ? "Event store unavailable — apply P26 migration and ensure service-role reads."
          : undefined,
    });
  }

  const consentAccepted = await countEvent(admin, "analytics_consent_accepted", since);

  function conv(
    id: string,
    label: string,
    numName: string,
    denName: string,
    definition: string,
  ): ActivationConversion {
    const numerator = byName.get(numName) ?? null;
    const denominator = byName.get(denName) ?? null;
    const unavailable =
      numerator === null || denominator === null
        ? "Missing event counts (migration not applied or query failed)."
        : undefined;
    return {
      id,
      label,
      numerator,
      denominator,
      percent: unavailable ? null : conversionPercent(numerator, denominator),
      definition,
      available: unavailable === undefined,
      unavailableReason: unavailable,
    };
  }

  return {
    window,
    windowStartIso: since,
    generatedAtIso: new Date().toISOString(),
    measurementNote:
      "Event-based counts require explicit analytics consent. They are not interchangeable with P25 database-derived cumulative totals.",
    retentionDaysProposed: ANALYTICS_RETENTION_DAYS_PROPOSED,
    events,
    conversions: [
      conv(
        "registration",
        "Registration completion",
        "registration_completed",
        "registration_started",
        "Completed signups ÷ registration starts (consented sessions only).",
      ),
      conv(
        "player_onboarding",
        "Player onboarding completion",
        "player_onboarding_completed",
        "player_onboarding_started",
        "Successful onboarding persistence ÷ onboarding page starts.",
      ),
      conv(
        "discovery_enable",
        "Discovery enable vs profile complete events",
        "discovery_consent_enabled",
        "player_profile_completed",
        "Discovery opt-ins ÷ profile-completed events (not a DB completeness census).",
      ),
    ],
    consentAcceptedEvents: consentAccepted.count,
    limitations: [
      "No events are collected without analytics consent.",
      "Organiser create / tournament publish success events are not instrumented while write kill-switches remain off.",
      "DAU/WAU is not calculated until active-user definition is product-approved.",
      `Proposed retention is ${ANALYTICS_RETENTION_DAYS_PROPOSED} days; purge is not scheduled until explicitly authorized.`,
      "Pre-consent activity is never linked to authenticated identities.",
    ],
  };
}
