import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SUBJECTIVE_RATING_FIELDS } from "../domain/import-csv";
import { COLLECTIBLES_WRITE_ENFORCEMENT } from "../server/flags";

const B_PATH = path.join(
  process.cwd(),
  "supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql",
);
const B1_PATH = path.join(
  process.cwd(),
  "supabase/migrations/20261215000002_p30_2_b1_reads_and_historical_import.sql",
);
const B = readFileSync(B_PATH, "utf8");
const B1 = readFileSync(B1_PATH, "utf8");

function functionBody(src: string, fnName: string): string {
  const marker = `create or replace function public.${fnName}`;
  const start = src.lastIndexOf(marker);
  expect(start, fnName).toBeGreaterThanOrEqual(0);
  const next = src.indexOf("create or replace function public.", start + marker.length);
  return next === -1 ? src.slice(start) : src.slice(start, next);
}

describe("P30.2-B1 migration SQL security", () => {
  it("documents local draft / no production apply", () => {
    expect(B1).toMatch(/Production apply is NOT authorized/i);
  });

  it("checksums are stable hex digests", () => {
    const bSha = createHash("sha256").update(B, "utf8").digest("hex").toUpperCase();
    const b1Sha = createHash("sha256").update(B1, "utf8").digest("hex").toUpperCase();
    expect(bSha).toMatch(/^[A-F0-9]{64}$/);
    expect(b1Sha).toMatch(/^[A-F0-9]{64}$/);
  });

  it("separates admin reads from curated write kill switch", () => {
    const reader = functionBody(B1, "collectibles_assert_curated_reader");
    expect(reader).toContain("is_super_admin");
    expect(reader).toMatch(/Does NOT check collectibles_runtime\.curated_writes_enabled/);
    expect(reader).not.toMatch(/from public\.collectibles_runtime/);
    expect(reader).toContain("set search_path = ''");

    const list = functionBody(B1, "admin_list_historical_players");
    expect(list).toContain("collectibles_assert_curated_reader");
    expect(list).not.toContain("collectibles_assert_curated_writer");

    const writer = functionBody(B, "collectibles_assert_curated_writer");
    expect(writer).toContain("curated_writes_enabled");

    expect(COLLECTIBLES_WRITE_ENFORCEMENT.adminReadsRequireWriteKillSwitch).toBe(
      false,
    );
  });

  it("import apply requires curated writer and never auto-publishes", () => {
    const apply = functionBody(B1, "admin_apply_historical_csv_import");
    expect(apply).toContain("collectibles_assert_curated_writer");
    expect(apply).toContain("'draft'");
    expect(apply).toContain("imported_unverified");
    expect(apply).not.toMatch(/status\s*=\s*'published'/);
    expect(apply).not.toContain("likeness_permissions");
  });

  it("keeps subjective ratings out of structured tables (raw JSON only)", () => {
    for (const field of SUBJECTIVE_RATING_FIELDS) {
      expect(B1).not.toMatch(
        new RegExp(`add column[\\s\\S]*${field}`, "i"),
      );
    }
    expect(B1).toContain("raw_payload");
  });

  it("creates import + claim tables with RLS and SELECT-only grants", () => {
    for (const table of [
      "collectible_import_batches",
      "collectible_import_raw_rows",
      "historical_player_stat_snapshots",
      "historical_player_achievement_claims",
    ]) {
      expect(B1).toContain(`create table if not exists public.${table}`);
      expect(B1).toContain(`alter table public.${table} enable row level security`);
      expect(B1).toContain(`revoke all on table public.${table} from anon`);
      expect(B1).toContain(`grant select on table public.${table} to authenticated`);
    }
  });

  it("marks DOB as private in comments", () => {
    expect(B1).toMatch(/date_of_birth[\s\S]*Never project publicly/i);
  });
});
