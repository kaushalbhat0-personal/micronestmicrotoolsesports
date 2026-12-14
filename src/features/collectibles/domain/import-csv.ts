import { createHash } from "node:crypto";
import { normalizeDisplayName } from "./normalize";

export const HISTORICAL_DATASET_FILENAME =
  "indian_pubg_bgmi_legends_2018_2026.csv";

export const HISTORICAL_DATASET_PROVENANCE =
  "Dataset-level provenance: combined career aggregates are standardized Tier-1/A-Tier and major-finals estimates derived from Liquipedia and eSportStats tournament records. This is not independent per-player verification.";

/** Fields that must remain private / non-public projections. */
export const IMPORT_PRIVATE_FIELDS = [
  "dob",
  "date_of_birth",
  "real_name",
  "striking_rating",
  "survival_rating",
  "igling_rating",
  "clutch_rating",
  "legacy_impact_rating",
] as const;

/** Subjective ratings — archive only; never public card stats/power. */
export const SUBJECTIVE_RATING_FIELDS = [
  "striking_rating",
  "survival_rating",
  "igling_rating",
  "clutch_rating",
  "legacy_impact_rating",
] as const;

export const EXPECTED_CSV_HEADERS = [
  "player_id",
  "ign",
  "real_name",
  "dob",
  "era",
  "status",
  "primary_role",
  "secondary_role",
  "current_or_last_team",
  "notable_teams",
  "major_tournaments_won",
  "individual_awards",
  "combined_kills",
  "combined_damage",
  "avg_survival_time",
  "total_survival_minutes",
  "signature_card_title",
  "rarity_tier",
  "striking_rating",
  "survival_rating",
  "igling_rating",
  "clutch_rating",
  "legacy_impact_rating",
  "career_highlights",
] as const;

export type CsvRow = Record<(typeof EXPECTED_CSV_HEADERS)[number], string>;

export type ValidatedImportRow = {
  sourceRowNumber: number;
  playerId: string;
  ign: string;
  normalizedIgn: string;
  ok: boolean;
  errors: string[];
  warnings: string[];
  raw: CsvRow;
  normalized: {
    dob: string | null;
    combinedKills: number | null;
    combinedDamage: number | null;
    avgSurvivalSeconds: number | null;
    totalSurvivalMinutes: number | null;
    rarityTier: string | null;
  };
};

export type ImportValidationReport = {
  filename: string;
  sha256: string;
  delimiter: ",";
  encodingNote: "utf-8";
  headerCount: number;
  headersMatch: boolean;
  missingHeaders: string[];
  extraHeaders: string[];
  dataRowCount: number;
  validRowCount: number;
  invalidRowCount: number;
  duplicatePlayerIds: string[];
  duplicateNormalizedIgns: Array<{ ign: string; playerIds: string[] }>;
  rarityValues: string[];
  statusValues: string[];
  rows: ValidatedImportRow[];
};

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

export function sha256Hex(content: string | Buffer): string {
  return createHash("sha256").update(content).digest("hex").toUpperCase();
}

export function parseSurvivalTimeToSeconds(value: string): number | null {
  const trimmed = value.trim();
  const m = /^(\d{1,2}):(\d{2})$/.exec(trimmed);
  if (!m) return null;
  const mm = Number(m[1]);
  const ss = Number(m[2]);
  if (ss >= 60) return null;
  return mm * 60 + ss;
}

export function parseOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
  return Number(trimmed);
}

export function validateHistoricalCsv(
  content: string,
  filename = HISTORICAL_DATASET_FILENAME,
): ImportValidationReport {
  const sha256 = sha256Hex(content);
  const normalized = content.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  const lines = normalized.split("\n").filter((l, idx, arr) => {
    if (l.length > 0) return true;
    return idx < arr.length - 1;
  });
  const headerLine = lines[0] ?? "";
  const headers = parseCsvLine(headerLine).map((h) => h.trim());
  const expected = [...EXPECTED_CSV_HEADERS];
  const missingHeaders = expected.filter((h) => !headers.includes(h));
  const extraHeaders = headers.filter(
    (h) => !expected.includes(h as (typeof expected)[number]),
  );
  const headersMatch =
    missingHeaders.length === 0 && extraHeaders.length === 0;

  const rows: ValidatedImportRow[] = [];
  const playerIdCounts = new Map<string, number>();
  const ignMap = new Map<string, string[]>();

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i]!;
    if (!line.trim()) continue;
    const cols = parseCsvLine(line);
    const raw = {} as CsvRow;
    for (let c = 0; c < expected.length; c++) {
      const key = expected[c]!;
      raw[key] = (cols[c] ?? "").trim();
    }

    const errors: string[] = [];
    const warnings: string[] = [];
    if (!raw.player_id) errors.push("missing_player_id");
    if (!raw.ign) errors.push("missing_ign");
    if (raw.dob && !/^\d{4}-\d{2}-\d{2}$/.test(raw.dob)) {
      errors.push("invalid_dob");
    }
    const kills = parseOptionalNumber(raw.combined_kills);
    const damage = parseOptionalNumber(raw.combined_damage);
    const survivalSec = parseSurvivalTimeToSeconds(raw.avg_survival_time);
    const survivalMin = parseOptionalNumber(raw.total_survival_minutes);
    if (raw.combined_kills && kills === null) errors.push("invalid_combined_kills");
    if (raw.combined_damage && damage === null)
      errors.push("invalid_combined_damage");
    if (raw.avg_survival_time && survivalSec === null)
      errors.push("invalid_avg_survival_time");
    if (raw.total_survival_minutes && survivalMin === null)
      errors.push("invalid_total_survival_minutes");

    for (const rating of SUBJECTIVE_RATING_FIELDS) {
      const n = parseOptionalNumber(raw[rating]);
      if (raw[rating] && (n === null || n < 1 || n > 99)) {
        warnings.push(`subjective_rating_out_of_range:${rating}`);
      }
    }

    const normalizedIgn = normalizeDisplayName(raw.ign) ?? "";
    if (raw.player_id) {
      playerIdCounts.set(
        raw.player_id,
        (playerIdCounts.get(raw.player_id) ?? 0) + 1,
      );
    }
    if (normalizedIgn) {
      const list = ignMap.get(normalizedIgn) ?? [];
      list.push(raw.player_id || `row-${i}`);
      ignMap.set(normalizedIgn, list);
    }

    rows.push({
      sourceRowNumber: i,
      playerId: raw.player_id,
      ign: raw.ign,
      normalizedIgn,
      ok: errors.length === 0,
      errors,
      warnings,
      raw,
      normalized: {
        dob: raw.dob && /^\d{4}-\d{2}-\d{2}$/.test(raw.dob) ? raw.dob : null,
        combinedKills: kills,
        combinedDamage: damage,
        avgSurvivalSeconds: survivalSec,
        totalSurvivalMinutes: survivalMin,
        rarityTier: raw.rarity_tier || null,
      },
    });
  }

  const duplicatePlayerIds = [...playerIdCounts.entries()]
    .filter(([, n]) => n > 1)
    .map(([id]) => id);

  const duplicateNormalizedIgns = [...ignMap.entries()]
    .filter(([, ids]) => new Set(ids).size > 1 || ids.length > 1)
    .filter(([, ids]) => new Set(ids).size > 1)
    .map(([ign, playerIds]) => ({
      ign,
      playerIds: [...new Set(playerIds)],
    }));

  // Also flag same IGN appearing more than once even with same id
  for (const [ign, ids] of ignMap) {
    if (ids.length > 1 && !duplicateNormalizedIgns.some((d) => d.ign === ign)) {
      if (new Set(ids).size === 1) {
        // same player id repeated — covered by duplicatePlayerIds
        continue;
      }
    }
  }

  return {
    filename,
    sha256,
    delimiter: ",",
    encodingNote: "utf-8",
    headerCount: headers.length,
    headersMatch,
    missingHeaders,
    extraHeaders,
    dataRowCount: rows.length,
    validRowCount: rows.filter((r) => r.ok).length,
    invalidRowCount: rows.filter((r) => !r.ok).length,
    duplicatePlayerIds,
    duplicateNormalizedIgns,
    rarityValues: [...new Set(rows.map((r) => r.raw.rarity_tier).filter(Boolean))],
    statusValues: [...new Set(rows.map((r) => r.raw.status).filter(Boolean))],
    rows,
  };
}

export function rowsToImportPayload(report: ImportValidationReport): Record<string, string>[] {
  return report.rows.map((r) => ({ ...r.raw }));
}
