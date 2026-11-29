/**
 * P26 event taxonomy — single source for allowlisted names and property keys.
 * Keep in sync with supabase migration analytics_event_name_allowed().
 */

export const ANALYTICS_EVENT_VERSION = 1 as const;

export const ANALYTICS_EVENT_NAMES = [
  "registration_started",
  "registration_completed",
  "player_onboarding_started",
  "player_onboarding_completed",
  "player_profile_completed",
  "profile_share_link_copied",
  "profile_card_png_exported",
  "discovery_consent_enabled",
  "discovery_consent_disabled",
  "organiser_onboarding_started",
  "organiser_workspace_viewed",
  "organiser_creation_completed",
  "tournament_directory_viewed",
  "tournament_detail_viewed",
  "tool_opened",
  "tool_completed",
  "analytics_consent_accepted",
  "analytics_consent_declined",
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENT_NAMES)[number];

/** Property keys allowed per event. Empty = no properties. */
export const EVENT_PROPERTY_ALLOWLIST: Record<AnalyticsEventName, ReadonlyArray<string>> = {
  registration_started: ["intent"],
  registration_completed: ["intent"],
  player_onboarding_started: [],
  player_onboarding_completed: [],
  player_profile_completed: ["source"],
  profile_share_link_copied: ["surface"],
  profile_card_png_exported: ["surface"],
  discovery_consent_enabled: [],
  discovery_consent_disabled: [],
  organiser_onboarding_started: [],
  organiser_workspace_viewed: [],
  organiser_creation_completed: [],
  tournament_directory_viewed: [],
  tournament_detail_viewed: [],
  tool_opened: ["tool_slug"],
  tool_completed: ["tool_slug", "completion_kind"],
  analytics_consent_accepted: [],
  analytics_consent_declined: [],
};

/** Keys that must never appear in properties (defense in depth). */
export const FORBIDDEN_PROPERTY_KEYS = [
  "email",
  "phone",
  "name",
  "display_name",
  "handle",
  "ign",
  "game_user_id",
  "claimed_game_user_id",
  "password",
  "token",
  "evidence",
  "storage_path",
  "ip",
  "user_agent",
  "ua",
  "fingerprint",
  "location",
  "lat",
  "lng",
] as const;

export const CONSENT_COOKIE = "fragix_analytics_consent";
export const ANON_ID_COOKIE = "fragix_analytics_anon";
export const SESSION_ID_COOKIE = "fragix_analytics_session";

export const ANALYTICS_RETENTION_DAYS_PROPOSED = 90;

export const ANALYTICS_RATE_LIMIT = {
  limit: 60,
  windowSeconds: 60,
} as const;
