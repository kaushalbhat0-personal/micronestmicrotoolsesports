// Organizer workspace form parsing (P9 / UI-01D). Pure module: converts untrusted
// form records to the strict writer input contracts. Used by the route
// server actions; tested directly without a database. Parsing NEVER invents
// protected values: owner_user_id, created_by, trust_state, lifecycle,
// counts and membership cause strict-schema rejection, surfaced as messages.
//
// Presentation boundary: rupee strings and wall-clock date/time convert here
// into existing amountMinor + timestamptz ISO contracts. Legacy minor/ISO
// field names remain accepted for existing tests and callers.

import {
  parseCreateOrganizerInput,
  parseCreateTournamentInput,
  parseUpdateTournamentInput,
} from "@/features/organizers/server/organizer-writer";
import { OrganizerDirectoryValidationError } from "@/features/organizers/domain/organizer";
import {
  DEFAULT_DISPLAY_TIMEZONE,
  parseRupeesToMinor,
  wallTimeToIsoInstant,
} from "@/features/tournaments/domain/presentation";
import { isValidTimezone } from "@/features/tournaments/domain/dates";
import { slugifyTournamentTitle } from "@/features/tournaments/domain/slug";

export interface ParsedOrganizerWorkspaceForm {
  ok: boolean;
  value?: unknown;
  message?: string;
}

function readString(record: Record<string, unknown>, key: string): unknown {
  const value = record[key];
  return typeof value === "string" ? value : undefined;
}

function readOptionalString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  if (typeof value !== "string") {
    return undefined;
  }
  return value.trim() === "" ? undefined : value;
}

function readStringArray(record: Record<string, unknown>, key: string): string[] | undefined {
  const value = record[key];
  if (typeof value !== "string") {
    return undefined;
  }
  const parts = value
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0);
  return parts.length > 0 ? parts : undefined;
}

function resolveTimezone(record: Record<string, unknown>): string {
  const raw = readOptionalString(record, "timezone") ?? DEFAULT_DISPLAY_TIMEZONE;
  return isValidTimezone(raw) ? raw : DEFAULT_DISPLAY_TIMEZONE;
}

/**
 * Prefer wall-clock date+time fields; fall back to legacy ISO `instantKey`.
 * Empty date and time together → undefined (optional fields).
 * Partial date/time → invalid sentinel that Zod rejects.
 */
function resolveInstant(
  record: Record<string, unknown>,
  dateKey: string,
  timeKey: string,
  instantKey: string,
  timeZone: string,
): string | undefined {
  const date = readOptionalString(record, dateKey);
  const time = readOptionalString(record, timeKey);
  const legacy = readOptionalString(record, instantKey);

  if (date !== undefined || time !== undefined) {
    if (date === undefined || time === undefined) {
      return "invalid";
    }
    return wallTimeToIsoInstant(date, time, timeZone) ?? "invalid";
  }

  return legacy;
}

function readMoneyMinor(record: Record<string, unknown>, key: string): number | undefined {
  const value = record[key];
  if (typeof value !== "string" || value.trim() === "") {
    return undefined;
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    return Number.NaN as unknown as undefined;
  }
  return parsed;
}

/**
 * Accept rupee string (`entryFeeRupees`) or legacy minor (`entryFeeMinor`).
 * Rupee path wins when present (including empty → omit / null semantics via Zod).
 * Currency defaults to INR for the rupee path.
 */
function toMoneyInput(
  record: Record<string, unknown>,
  amountMinorKey: string,
  currencyKey: string,
  rupeesKey: string,
): { amountMinor: number; currency: string } | undefined {
  const rupeesRaw = record[rupeesKey];
  if (typeof rupeesRaw === "string") {
    const parsed = parseRupeesToMinor(rupeesRaw);
    if (!parsed.ok) {
      return { amountMinor: Number.NaN, currency: "INR" };
    }
    if (parsed.amountMinor === null) {
      return undefined;
    }
    const currencyRaw = readOptionalString(record, currencyKey);
    return {
      amountMinor: parsed.amountMinor,
      currency: (currencyRaw ?? "INR").toUpperCase(),
    };
  }

  const amount = readMoneyMinor(record, amountMinorKey);
  const currencyRaw = readOptionalString(record, currencyKey);
  if (amount === undefined && currencyRaw === undefined) {
    return undefined;
  }
  return { amountMinor: amount as number, currency: (currencyRaw ?? "").toUpperCase() };
}

// Parse an organizer-creation form record into the strict creation contract.
export function parseCreateOrganizerForm(
  record: Record<string, unknown>
): ParsedOrganizerWorkspaceForm {
  const candidate = {
    slug: readString(record, "slug"),
    name: readString(record, "name"),
    description: readOptionalString(record, "description"),
    regionCode: readString(record, "regionCode"),
    organizerType: readString(record, "organizerType"),
    gameKeys: readStringArray(record, "gameKeys"),
    websiteUrl: readOptionalString(record, "websiteUrl"),
    // Protected keys, when present, MUST fail validation (strict schema):
    // they are forwarded deliberately so the schema can reject them.
    ...(record["created_by"] !== undefined ? { created_by: record["created_by"] } : {}),
    ...(record["trust_state"] !== undefined ? { trust_state: record["trust_state"] } : {}),
  };
  try {
    return { ok: true, value: parseCreateOrganizerInput(candidate) };
  } catch (error) {
    if (error instanceof OrganizerDirectoryValidationError) {
      return { ok: false, message: "Check the highlighted fields and try again." };
    }
    throw error;
  }
}

function resolveCreateSlug(record: Record<string, unknown>): string | undefined {
  // Prefer an explicit slug (legacy tests / rare callers). Otherwise derive from title.
  const provided = readOptionalString(record, "slug");
  if (provided !== undefined) {
    return provided;
  }
  const title = readOptionalString(record, "title");
  if (title === undefined) {
    return undefined;
  }
  return slugifyTournamentTitle(title);
}

// Parse a tournament-draft form record into the strict creation contract.
export function parseCreateTournamentForm(
  record: Record<string, unknown>
): ParsedOrganizerWorkspaceForm {
  const timezone = resolveTimezone(record);
  const candidate = {
    organizerId: readString(record, "organizerId"),
    slug: resolveCreateSlug(record),
    title: readString(record, "title"),
    description: readOptionalString(record, "description"),
    gameKey: readString(record, "gameKey") ?? "bgmi",
    regionCode: readString(record, "regionCode"),
    format: readString(record, "format"),
    startsAt: resolveInstant(record, "startsDate", "startsTime", "startsAt", timezone),
    endsAt: resolveInstant(record, "endsDate", "endsTime", "endsAt", timezone),
    timezone,
    entryFee: toMoneyInput(record, "entryFeeMinor", "entryFeeCurrency", "entryFeeRupees"),
    prizePool: toMoneyInput(record, "prizePoolMinor", "prizePoolCurrency", "prizePoolRupees"),
    registration: {
      method: "external" as const,
      url: readString(record, "registrationUrl"),
      contactInstructions: readOptionalString(record, "contactInstructions"),
    },
    registrationClosesAt: resolveInstant(
      record,
      "registrationClosesDate",
      "registrationClosesTime",
      "registrationClosesAt",
      timezone,
    ),
    // Protected keys forwarded so strict validation rejects them.
    ...(record["created_by"] !== undefined ? { created_by: record["created_by"] } : {}),
    ...(record["lifecycle"] !== undefined ? { lifecycle: record["lifecycle"] } : {}),
    ...(record["verified"] !== undefined ? { verified: record["verified"] } : {}),
  };
  try {
    return { ok: true, value: parseCreateTournamentInput(candidate) };
  } catch (error) {
    if (error instanceof OrganizerDirectoryValidationError) {
      return { ok: false, message: "Check the highlighted fields and try again." };
    }
    throw error;
  }
}

// Parse a tournament-edit form record into the strict update contract.
export function parseUpdateTournamentForm(
  tournamentId: string,
  record: Record<string, unknown>
): ParsedOrganizerWorkspaceForm {
  const timezone = resolveTimezone(record);
  const candidate = {
    tournamentId,
    patch: {
      title: readString(record, "title"),
      description: readOptionalString(record, "description"),
      regionCode: readString(record, "regionCode"),
      format: readString(record, "format"),
      startsAt: resolveInstant(record, "startsDate", "startsTime", "startsAt", timezone),
      endsAt: resolveInstant(record, "endsDate", "endsTime", "endsAt", timezone),
      timezone,
      entryFee: toMoneyInput(record, "entryFeeMinor", "entryFeeCurrency", "entryFeeRupees"),
      prizePool: toMoneyInput(record, "prizePoolMinor", "prizePoolCurrency", "prizePoolRupees"),
      registration: {
        method: "external" as const,
        url: readString(record, "registrationUrl"),
        contactInstructions: readOptionalString(record, "contactInstructions"),
      },
      registrationClosesAt: resolveInstant(
        record,
        "registrationClosesDate",
        "registrationClosesTime",
        "registrationClosesAt",
        timezone,
      ),
      // Protected keys forwarded so strict validation rejects them.
      ...(record["slug"] !== undefined ? { slug: record["slug"] } : {}),
      ...(record["gameKey"] !== undefined ? { gameKey: record["gameKey"] } : {}),
      ...(record["organizerId"] !== undefined ? { organizerId: record["organizerId"] } : {}),
      ...(record["lifecycle"] !== undefined ? { lifecycle: record["lifecycle"] } : {}),
    },
  };
  try {
    return { ok: true, value: parseUpdateTournamentInput(candidate) };
  } catch (error) {
    if (error instanceof OrganizerDirectoryValidationError) {
      return { ok: false, message: "Check the highlighted fields and try again." };
    }
    throw error;
  }
}
