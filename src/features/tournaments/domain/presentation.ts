// UI-01B central presentation layer for tournaments.
// Display-only: never mutate DB enums, RPC contracts, or stored timestamps.
// Internal identifiers stay in domain/server code; user-facing strings live here.

import type { OrganizerTournamentLifecycle } from "@/features/organizers/domain/permissions";
import { MAX_MONEY_MINOR, type MoneyAmount } from "./money";
import { formatInTimezone, isValidTimezone, parseInstantMs } from "./dates";
import { getGameByKey } from "@/lib/game-catalog/catalog";
import type { BgmiRegion } from "@/features/player-profile/schemas/game";
import type { TournamentStatus, ParticipationFormat } from "./tournament";

/** Mirrors TournamentModerationDecision — kept local to avoid domain import cycles. */
type ModerationDecisionKey = "publish" | "return_to_draft" | "republish" | "unpublish";

// ---------------------------------------------------------------------------
// Tournament status / lifecycle labels
// ---------------------------------------------------------------------------

const LIFECYCLE_LABELS: Record<OrganizerTournamentLifecycle, string> = {
  draft: "Draft",
  submitted: "Pending review",
  published: "Published",
  unpublished: "Withdrawn",
  archived: "Archived",
};

export function tournamentStatusLabel(lifecycle: OrganizerTournamentLifecycle): string {
  return LIFECYCLE_LABELS[lifecycle];
}

/** @deprecated Prefer tournamentStatusLabel — kept for existing imports. */
export function tournamentLifecycleLabel(lifecycle: OrganizerTournamentLifecycle): string {
  return tournamentStatusLabel(lifecycle);
}

const EVENT_STATUS_LABELS: Record<TournamentStatus, string> = {
  upcoming: "Upcoming",
  ongoing: "Live now",
  completed: "Completed",
};

export function eventStatusLabel(status: TournamentStatus): string {
  return EVENT_STATUS_LABELS[status];
}

const FORMAT_LABELS: Record<ParticipationFormat, string> = {
  team: "Team",
  individual: "Individual",
  both: "Team or individual",
};

export function participationFormatLabel(format: ParticipationFormat): string {
  return FORMAT_LABELS[format];
}

// ---------------------------------------------------------------------------
// Moderation decisions
// ---------------------------------------------------------------------------

const MODERATION_DECISION_LABELS: Record<ModerationDecisionKey, string> = {
  publish: "Approve and publish",
  return_to_draft: "Return for changes",
  republish: "Publish again",
  unpublish: "Unpublish listing",
};

export function moderationDecisionLabel(decision: ModerationDecisionKey): string {
  return MODERATION_DECISION_LABELS[decision];
}

export function moderationDecisionLabelOrFallback(decision: string): string {
  if (Object.prototype.hasOwnProperty.call(MODERATION_DECISION_LABELS, decision)) {
    return MODERATION_DECISION_LABELS[decision as ModerationDecisionKey];
  }
  return "Moderation update";
}

// ---------------------------------------------------------------------------
// Currency — Indian Rupees presentation + safe paise boundary conversion
// ---------------------------------------------------------------------------

export const INR_CURRENCY = "INR" as const;
export const INR_MINOR_PER_MAJOR = 100 as const;

/**
 * Format a minor-unit amount as Indian Rupees with Indian grouping.
 * Examples: ₹500 · ₹1,00,000 · ₹12,50,000
 * Never exposes storage terminology in the returned string.
 */
export function formatInrFromMinor(amountMinor: number): string {
  if (!Number.isInteger(amountMinor) || amountMinor < 0) {
    return "₹0";
  }
  const major = Math.trunc(amountMinor / INR_MINOR_PER_MAJOR);
  const fraction = amountMinor % INR_MINOR_PER_MAJOR;
  const formattedMajor = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(major);

  if (fraction === 0) {
    return `₹${formattedMajor}`;
  }
  const fracStr = String(fraction).padStart(2, "0");
  return `₹${formattedMajor}.${fracStr}`;
}

export function formatMoneyAmountInr(amount: MoneyAmount): string {
  if (amount.currency !== INR_CURRENCY) {
    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: amount.currency,
        maximumFractionDigits: amount.amountMinor % 100 === 0 ? 0 : 2,
      }).format(amount.amountMinor / 100);
    } catch {
      return `${amount.currency} ${formatInrFromMinor(amount.amountMinor).replace(/^₹/, "")}`;
    }
  }
  return formatInrFromMinor(amount.amountMinor);
}

export function formatEntryFeeInr(fee: MoneyAmount | null): string {
  if (fee === null) {
    return "Not disclosed";
  }
  if (fee.amountMinor === 0) {
    return "Free entry";
  }
  return formatMoneyAmountInr(fee);
}

export function formatPrizePoolInr(prize: MoneyAmount | null): string {
  if (prize === null) {
    return "Not disclosed";
  }
  return formatMoneyAmountInr(prize);
}

export type RupeeParseResult =
  | { ok: true; amountMinor: number }
  | { ok: false; error: string };

/**
 * Parse a user-entered rupee amount into integer minor units (paise).
 * Accepts: "500", "500.5", "500.50", "1,00,000", "₹1,00,000".
 * Rejects more than 2 decimal places and non-numeric junk.
 * Empty / whitespace → null (caller decides optional vs required).
 */
export function parseRupeesToMinor(raw: string): RupeeParseResult | { ok: true; amountMinor: null } {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: true, amountMinor: null };
  }

  const normalized = trimmed
    .replace(/₹/g, "")
    .replace(/,/g, "")
    .replace(/\s+/g, "")
    .trim();

  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return { ok: false, error: "Enter a valid amount in rupees." };
  }

  if (normalized.startsWith("-")) {
    return { ok: false, error: "Amount cannot be negative." };
  }

  const [wholePart = "0", fractionPart] = normalized.split(".");
  if (fractionPart !== undefined && fractionPart.length > 2) {
    return { ok: false, error: "Use at most two digits after the decimal." };
  }

  const whole = Number.parseInt(wholePart, 10);
  if (!Number.isSafeInteger(whole) || whole < 0) {
    return { ok: false, error: "Enter a valid amount in rupees." };
  }

  const fracPadded = (fractionPart ?? "").padEnd(2, "0").slice(0, 2);
  const frac = fracPadded.length === 0 ? 0 : Number.parseInt(fracPadded, 10);
  if (!Number.isInteger(frac) || frac < 0 || frac > 99) {
    return { ok: false, error: "Enter a valid amount in rupees." };
  }

  // Integer arithmetic only — avoid float rounding.
  if (whole > Math.floor(MAX_MONEY_MINOR / INR_MINOR_PER_MAJOR)) {
    return { ok: false, error: "Amount is too large." };
  }
  const amountMinor = whole * INR_MINOR_PER_MAJOR + frac;
  if (amountMinor > MAX_MONEY_MINOR) {
    return { ok: false, error: "Amount is too large." };
  }

  return { ok: true, amountMinor };
}

/** Convert stored minor units to a rupee input string (no grouping). */
export function minorToRupeeInput(amountMinor: number | null | undefined): string {
  if (amountMinor === null || amountMinor === undefined) {
    return "";
  }
  if (!Number.isInteger(amountMinor) || amountMinor < 0) {
    return "";
  }
  const whole = Math.trunc(amountMinor / INR_MINOR_PER_MAJOR);
  const frac = amountMinor % INR_MINOR_PER_MAJOR;
  if (frac === 0) {
    return String(whole);
  }
  return `${whole}.${String(frac).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Date / time presentation
// ---------------------------------------------------------------------------

export const DEFAULT_DISPLAY_TIMEZONE = "Asia/Kolkata" as const;
export const DEFAULT_TIMEZONE_LABEL = "India Standard Time" as const;

const KNOWN_TIMEZONE_LABELS: Record<string, string> = {
  "Asia/Kolkata": DEFAULT_TIMEZONE_LABEL,
  "Asia/Calcutta": DEFAULT_TIMEZONE_LABEL,
  UTC: "Coordinated Universal Time",
  "Etc/UTC": "Coordinated Universal Time",
};

export function timezoneDisplayLabel(timeZone: string): string {
  const known = KNOWN_TIMEZONE_LABELS[timeZone];
  if (known !== undefined) {
    return known;
  }
  if (!isValidTimezone(timeZone)) {
    return DEFAULT_TIMEZONE_LABEL;
  }
  try {
    const parts = new Intl.DateTimeFormat("en-IN", {
      timeZone,
      timeZoneName: "long",
    }).formatToParts(new Date());
    const name = parts.find((p) => p.type === "timeZoneName")?.value;
    if (name && name.trim().length > 0) {
      return name;
    }
  } catch {
    // fall through
  }
  return timeZone.replace(/_/g, " ");
}

export function formatTournamentDateTime(
  isoInstant: string,
  timeZone: string = DEFAULT_DISPLAY_TIMEZONE,
): string {
  return formatInTimezone(isoInstant, isValidTimezone(timeZone) ? timeZone : DEFAULT_DISPLAY_TIMEZONE);
}

export function formatTournamentDateTimeWithZone(
  isoInstant: string,
  timeZone: string = DEFAULT_DISPLAY_TIMEZONE,
): { dateTime: string; timeZoneLabel: string; timeZone: string } {
  const zone = isValidTimezone(timeZone) ? timeZone : DEFAULT_DISPLAY_TIMEZONE;
  return {
    dateTime: formatInTimezone(isoInstant, zone),
    timeZoneLabel: timezoneDisplayLabel(zone),
    timeZone: zone,
  };
}

/** Readable single-line: "1 Dec 2026, 15:30 (India Standard Time)". */
export function formatTournamentDateTimeLine(
  isoInstant: string,
  timeZone: string = DEFAULT_DISPLAY_TIMEZONE,
): string {
  const { dateTime, timeZoneLabel } = formatTournamentDateTimeWithZone(isoInstant, timeZone);
  const ms = parseInstantMs(isoInstant);
  if (ms === null) {
    return dateTime;
  }
  return `${dateTime} (${timeZoneLabel})`;
}

export type WallDateTimeParts = {
  readonly date: string; // YYYY-MM-DD
  readonly time: string; // HH:MM (24h)
};

function readZonedParts(
  instantMs: number,
  timeZone: string,
): { year: number; month: number; day: number; hour: number; minute: number; second: number } | null {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date(instantMs));
    const map = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    const year = Number(map["year"]);
    const month = Number(map["month"]);
    const day = Number(map["day"]);
    const hour = Number(map["hour"]);
    const minute = Number(map["minute"]);
    const second = Number(map["second"] ?? "0");
    if (
      ![year, month, day, hour, minute, second].every((n) => Number.isFinite(n))
    ) {
      return null;
    }
    return { year, month, day, hour, minute, second };
  } catch {
    return null;
  }
}

/**
 * Convert a wall-clock date + time in `timeZone` to a UTC ISO instant.
 * Does not treat the wall clock as UTC. Returns null on invalid input.
 */
export function wallTimeToIsoInstant(
  dateYmd: string,
  timeHm: string,
  timeZone: string = DEFAULT_DISPLAY_TIMEZONE,
): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateYmd)) {
    return null;
  }
  if (!/^\d{2}:\d{2}$/.test(timeHm)) {
    return null;
  }
  const zone = isValidTimezone(timeZone) ? timeZone : null;
  if (zone === null) {
    return null;
  }

  const [yearRaw, monthRaw, dayRaw] = dateYmd.split("-");
  const [hourRaw, minuteRaw] = timeHm.split(":");
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  const day = Number(dayRaw);
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (
    ![year, month, day, hour, minute].every((n) => Number.isInteger(n)) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  const desiredAsUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  let guess = desiredAsUtc;
  for (let i = 0; i < 4; i += 1) {
    const local = readZonedParts(guess, zone);
    if (local === null) {
      return null;
    }
    const localAsUtc = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
      local.second,
    );
    const diff = desiredAsUtc - localAsUtc;
    guess += diff;
    if (diff === 0) {
      break;
    }
  }

  const verified = readZonedParts(guess, zone);
  if (
    verified === null ||
    verified.year !== year ||
    verified.month !== month ||
    verified.day !== day ||
    verified.hour !== hour ||
    verified.minute !== minute
  ) {
    return null;
  }

  return new Date(guess).toISOString();
}

/** Split a stored timestamptz ISO instant into wall date/time for form controls. */
export function isoInstantToWallParts(
  isoInstant: string,
  timeZone: string = DEFAULT_DISPLAY_TIMEZONE,
): WallDateTimeParts | null {
  const ms = parseInstantMs(isoInstant);
  if (ms === null) {
    return null;
  }
  const zone = isValidTimezone(timeZone) ? timeZone : DEFAULT_DISPLAY_TIMEZONE;
  const local = readZonedParts(ms, zone);
  if (local === null) {
    return null;
  }
  return {
    date: `${String(local.year).padStart(4, "0")}-${String(local.month).padStart(2, "0")}-${String(local.day).padStart(2, "0")}`,
    time: `${String(local.hour).padStart(2, "0")}:${String(local.minute).padStart(2, "0")}`,
  };
}

// ---------------------------------------------------------------------------
// Game / region labels (supported catalogue only)
// ---------------------------------------------------------------------------

const BGMI_REGION_LABELS: Record<BgmiRegion, string> = {
  india: "India",
  asia: "Asia",
  europe: "Europe",
  "north-america": "North America",
  "south-america": "South America",
  "middle-east": "Middle East",
  online: "Online",
};

export function gameKeyLabel(gameKey: string): string {
  const game = getGameByKey(gameKey);
  return game?.shortName ?? gameKey.toUpperCase();
}

export function gameKeyLongLabel(gameKey: string): string {
  const game = getGameByKey(gameKey);
  return game?.name ?? gameKey;
}

export function regionCodeLabel(regionCode: string): string {
  if (regionCode in BGMI_REGION_LABELS) {
    return BGMI_REGION_LABELS[regionCode as BgmiRegion];
  }
  return regionCode
    .split("-")
    .map((part) => (part.length === 0 ? part : part[0]!.toUpperCase() + part.slice(1)))
    .join(" ");
}

// ---------------------------------------------------------------------------
// Presentation mapping notes (for later UI phases — do not render raw keys)
// ---------------------------------------------------------------------------

/**
 * Field/label migration map for UI-01C–F. Keys are current developer-facing
 * strings found in organiser/admin forms; values are approved user-facing copy.
 * Presentation helpers above implement the status/money/time/game rows.
 */
export const DEVELOPER_WORDING_MIGRATION = {
  "Starts at (UTC ISO)": "Start date and time",
  "Ends at (UTC ISO)": "End date and time",
  "Timezone (IANA)": "Time zone",
  "Display-only. Must be a valid IANA timezone.": "Shown to players in this time zone (India Standard Time by default).",
  "Entry fee (minor units)": "Entry fee (₹)",
  "Prize pool (minor units)": "Prize pool (₹)",
  "Tournament URL slug": "Tournament URL",
  slug: "Tournament URL",
  lifecycle: "Tournament status",
  submitted: "Pending review",
  unpublished: "Withdrawn",
  amountMinor: "(never show — convert at boundary)",
  UUID: "(never show)",
  "RPC error": "Friendly actionable message",
  "return_to_draft": "Return for changes",
  publish: "Approve and publish",
  republish: "Publish again",
  unpublish: "Unpublish listing",
} as const;
