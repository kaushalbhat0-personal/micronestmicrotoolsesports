import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_PROJECTION_COLUMNS } from "@/features/player-profile/domain/public-projection";
import {
  EXPECTED_CSV_HEADERS,
  HISTORICAL_DATASET_FILENAME,
  IMPORT_PRIVATE_FIELDS,
  SUBJECTIVE_RATING_FIELDS,
  parseSurvivalTimeToSeconds,
  sha256Hex,
  validateHistoricalCsv,
} from "../domain/import-csv";
import { COLLECTIBLES_WRITE_ENFORCEMENT } from "../server/flags";

const DATASET = path.join(
  process.cwd(),
  "docs/product-development/P30-tcg/datasets",
  HISTORICAL_DATASET_FILENAME,
);

describe("P30.2-B1 historical CSV validation (unit)", () => {
  const content = readFileSync(DATASET, "utf8");
  const report = validateHistoricalCsv(content);

  it("checksums the bundled dataset stably", () => {
    expect(report.sha256).toBe(sha256Hex(content));
    expect(report.sha256).toMatch(/^[A-F0-9]{64}$/);
    expect(report.sha256).toBe(
      "0A944840062AAE7A685B7548F972187FDDEB094AC83858180D7198E5CD5FAA9E",
    );
  });

  it("has 65 data rows and matching headers", () => {
    expect(report.dataRowCount).toBe(65);
    expect(report.headersMatch).toBe(true);
    expect(report.headerCount).toBe(EXPECTED_CSV_HEADERS.length);
    expect(report.validRowCount).toBe(65);
    expect(report.invalidRowCount).toBe(0);
  });

  it("finds no duplicate player_ids in the bundled file", () => {
    expect(report.duplicatePlayerIds).toEqual([]);
  });

  it("parses survival times as mm:ss", () => {
    expect(parseSurvivalTimeToSeconds("19:45")).toBe(19 * 60 + 45);
    expect(parseSurvivalTimeToSeconds("9:05")).toBe(9 * 60 + 5);
    expect(parseSurvivalTimeToSeconds("99")).toBeNull();
  });

  it("keeps subjective ratings and DOB out of public projections", () => {
    for (const field of [...IMPORT_PRIVATE_FIELDS, ...SUBJECTIVE_RATING_FIELDS]) {
      expect(PUBLIC_PROJECTION_COLUMNS).not.toContain(field);
    }
  });

  it("documents admin reads independent of write kill switch", () => {
    expect(COLLECTIBLES_WRITE_ENFORCEMENT.adminReadsRequireWriteKillSwitch).toBe(
      false,
    );
    expect(COLLECTIBLES_WRITE_ENFORCEMENT.adminReadsRequireSuperAdmin).toBe(true);
  });

  it("preserves rarity as editorial metadata values only", () => {
    expect(report.rarityValues.length).toBeGreaterThan(0);
    expect(report.rows.every((r) => r.raw.rarity_tier.length > 0)).toBe(true);
  });
});
