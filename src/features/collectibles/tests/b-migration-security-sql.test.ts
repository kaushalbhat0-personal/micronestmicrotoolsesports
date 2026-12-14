// Static SQL security regression for P30.2-B collectible subjects.
// Does not connect to remote DB. Does not apply migrations.

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_PROJECTION_COLUMNS } from "@/features/player-profile/domain/public-projection";
import { COLLECTIBLES_PRIVATE_FIELD_DENYLIST } from "../domain/types";
import {
  COLLECTIBLES_CURATED_WRITES_ENABLED,
  COLLECTIBLES_WRITE_ENFORCEMENT,
} from "../server/flags";

const MIG_PATH = path.join(
  process.cwd(),
  "supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql",
);
const MIG = readFileSync(MIG_PATH, "utf8");

const E2_MIG = readFileSync(
  path.join(
    process.cwd(),
    "supabase/migrations/20261214000003_p30_1_e2_tcg_identity_registry.sql",
  ),
  "utf8",
);

function functionBody(fnName: string): string {
  const marker = `create or replace function public.${fnName}`;
  const start = MIG.lastIndexOf(marker);
  expect(start, fnName).toBeGreaterThanOrEqual(0);
  const next = MIG.indexOf(
    "create or replace function public.",
    start + marker.length,
  );
  return next === -1 ? MIG.slice(start) : MIG.slice(start, next);
}

const TABLES = [
  "collectibles_runtime",
  "historical_players",
  "collectible_subjects",
  "likeness_permissions",
  "collectible_permission_evidence",
  "collectible_subject_card_links",
  "collectible_duplicate_reviews",
  "collectible_curation_audit",
] as const;

describe("P30.2-B collectibles migration SQL security", () => {
  it("documents local-draft / no production apply", () => {
    expect(MIG).toMatch(/Production apply is NOT authorized/i);
  });

  it("creates XOR subject registry and related tables", () => {
    for (const table of TABLES) {
      expect(MIG).toContain(`create table if not exists public.${table}`);
    }
    expect(MIG).toContain("collectible_subjects_xor_check");
    expect(MIG).toContain("collectible_subjects_user_uidx");
    expect(MIG).toContain("collectible_subjects_historical_uidx");
  });

  it("does not create a parallel edition catalog or trading tables", () => {
    expect(MIG).not.toMatch(/create table[\s\S]*collectible_editions/i);
    expect(MIG).not.toMatch(/create table[\s\S]*collectible_holdings/i);
    expect(MIG).not.toMatch(/create table[\s\S]*collectible_trades/i);
    expect(MIG).toContain("references public.tcg_player_cards");
  });

  it("enables RLS and revokes then grants SELECT-only on curated tables", () => {
    for (const table of TABLES) {
      expect(MIG).toContain(`alter table public.${table} enable row level security`);
      expect(MIG).toContain(`revoke all on table public.${table} from public`);
      expect(MIG).toContain(`revoke all on table public.${table} from anon`);
      expect(MIG).toContain(
        `revoke all on table public.${table} from authenticated`,
      );
    }
    expect(MIG).toContain(
      "grant select on table public.historical_players to authenticated",
    );
    expect(MIG).not.toMatch(
      /grant\s+(insert|update|delete)\s+on\s+table\s+public\.(historical_players|collectible_subjects)/i,
    );
  });

  it("admin SELECT policies require is_super_admin", () => {
    expect(MIG).toContain("using (public.is_super_admin())");
    expect(MIG).toMatch(/historical_players_admin_select/);
    expect(MIG).toMatch(/likeness_permissions_admin_select/);
    expect(MIG).toMatch(/collectible_permission_evidence_admin_select/);
  });

  it("DEFINER writers use empty search_path and assert curated writer", () => {
    for (const fn of [
      "admin_create_historical_player",
      "admin_set_historical_player_status",
      "admin_ensure_community_subject",
      "admin_upsert_likeness_permission",
      "admin_register_permission_evidence",
      "admin_bind_subject_tcg_card",
    ]) {
      const body = functionBody(fn);
      expect(body).toContain("security definer");
      expect(body).toContain("set search_path = ''");
      expect(body).toContain("collectibles_assert_curated_writer");
    }
  });

  it("DB kill switch is distinct from app flag and enforced in assert", () => {
    const assertBody = functionBody("collectibles_assert_curated_writer");
    expect(assertBody).toContain("collectibles curated writes disabled");
    expect(assertBody).toContain("is_super_admin");
    expect(COLLECTIBLES_WRITE_ENFORCEMENT.applicationPreventsDirectRpc).toBe(
      false,
    );
    expect(COLLECTIBLES_WRITE_ENFORCEMENT.databasePreventsDirectRpc).toBe(true);
    expect(typeof COLLECTIBLES_CURATED_WRITES_ENABLED).toBe("boolean");
  });

  it("publish requires approved name + tribute_publication permissions", () => {
    const body = functionBody("admin_set_historical_player_status");
    expect(body).toContain("permissions required for publish");
    expect(body).toContain("tribute_publication");
    expect(body).toContain("p.scope = 'name'");
  });

  it("duplicate create path requires acknowledged review (no auto-merge)", () => {
    const body = functionBody("admin_create_historical_player");
    expect(body).toContain("duplicate review required");
    expect(body).toContain("acknowledged_distinct");
    expect(body).not.toMatch(/auto.?merge/i);
  });

  it("community subject ensure does not touch TCG participation", () => {
    const body = functionBody("admin_ensure_community_subject");
    expect(body).not.toContain("tcg_card_participation");
    expect(body).not.toContain("set_tcg_card_participation");
    expect(body).not.toContain("is_discoverable");
  });

  it("card link forbids historical subjects", () => {
    const body = functionBody("admin_bind_subject_tcg_card");
    expect(body).toContain("only community subjects bind cards");
  });

  it("private evidence paths use exact-shape helper (not unrestricted collectibles/*)", () => {
    expect(MIG).toContain("storage_bucket = 'private-verification'");
    expect(MIG).toContain("private_verification_is_collectibles_evidence_path");
    expect(MIG).toContain(
      "public.private_verification_is_collectibles_evidence_path(storage_path)",
    );
    expect(MIG).toContain("private-verification collectibles admin select");
    expect(MIG).toContain(
      "and public.private_verification_is_collectibles_evidence_path(name)",
    );
    expect(MIG).not.toMatch(
      /\(storage\.foldername\(name\)\)\[1\]\s*=\s*'collectibles'/,
    );
    expect(MIG).not.toMatch(
      /drop policy if exists "private-verification owner /i,
    );
    expect(MIG).not.toMatch(/update\s+storage\.buckets/i);
  });

  it("does not widen PUBLIC_PROJECTION_COLUMNS with private collectibles fields", () => {
    for (const field of COLLECTIBLES_PRIVATE_FIELD_DENYLIST) {
      expect(PUBLIC_PROJECTION_COLUMNS).not.toContain(field);
    }
    expect(E2_MIG).not.toContain("likeness_permissions");
    expect(E2_MIG).not.toContain("collectible_permission_evidence");
  });

  it("preserves E2 tables and does not drop tcg_* objects", () => {
    expect(MIG).not.toMatch(/drop table.*(tcg_player_cards|tcg_editions)/i);
    expect(MIG).not.toMatch(/drop function.*mint_or_activate_standard_identity_card/i);
    expect(E2_MIG).toContain("create table if not exists public.tcg_player_cards");
  });
});
