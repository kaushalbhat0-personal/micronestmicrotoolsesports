// Static SQL security regression for P30.1-E2 TCG identity registry (post-repair).
// Does not connect to remote DB. Does not apply migrations.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_PROJECTION_COLUMNS } from "@/features/player-profile/domain/public-projection";
import {
  TCG_IDENTITY_WRITES_ENABLED,
  TCG_WRITE_ENFORCEMENT,
} from "../server/flags";

const MIG_PATH = path.join(
  process.cwd(),
  "supabase/migrations/20261214000003_p30_1_e2_tcg_identity_registry.sql",
);
const MIG = readFileSync(MIG_PATH, "utf8");

const PRE_REPAIR_SHA =
  "A70DBCF33CF364D4131F8D06D151F6C5B71D984D3836B810AE40E4605FF1E4F8";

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

describe("P30.1-E2 TCG migration SQL security (repaired)", () => {
  it("preserves the pre-repair checksum in the audit header", () => {
    expect(MIG).toContain(PRE_REPAIR_SHA);
    const current = createHash("sha256").update(MIG, "utf8").digest("hex").toUpperCase();
    expect(current).not.toBe(PRE_REPAIR_SHA);
    expect(current).toMatch(/^[A-F0-9]{64}$/);
  });

  it("documents local-draft / no production apply", () => {
    expect(MIG).toMatch(/Production apply is NOT authorized/i);
  });

  it("creates MVP tables plus runtime kill-switch table", () => {
    expect(MIG).toContain("create table if not exists public.tcg_card_participation");
    expect(MIG).toContain("create table if not exists public.tcg_editions");
    expect(MIG).toContain("create table if not exists public.tcg_player_cards");
    expect(MIG).toContain("create table if not exists public.tcg_identity_runtime");
    expect(MIG).not.toMatch(/create table[\s\S]*tcg_card_artwork/i);
  });

  it("R1: refreshes consented_at on re-consent and documents repeated affirmative", () => {
    const body = functionBody("set_tcg_card_participation");
    expect(body).toContain("withdrawn_at is not null");
    expect(body).toContain("participates is distinct from true");
    expect(body).toContain(
      "on conflict on constraint tcg_card_participation_pkey",
    );
    expect(MIG).toMatch(/Repeated affirmative while already opted in/);
  });

  it("R2: serializes mint and reactivates a single deterministic row", () => {
    const body = functionBody("mint_or_activate_standard_identity_card");
    expect(body).toContain("pg_advisory_xact_lock");
    expect(body).toContain("order by c.created_at asc, c.id asc");
    expect(body).toContain("limit 1");
    expect(body).toContain("for update");
    expect(body).toContain("unique_violation");
    // Must not bulk-reactivate every non-active row.
    expect(body).not.toMatch(
      /update public\.tcg_player_cards as c\s+set status = 'active'[\s\S]*status <> 'active'/,
    );
  });

  it("R3: public reader requires completeness like get_player_by_handle", () => {
    const pub = functionBody("get_public_tcg_identity_card");
    expect(pub).toContain("player_profile_is_complete");
    expect(pub).toContain("part.participates = true");
    expect(pub).toContain("pp.is_discoverable = true");
    expect(pub).toContain("pgp.is_visible = true");
    expect(pub).toContain("g.is_active = true");
    expect(pub).toContain("au.status = 'active'");
    expect(pub).not.toContain("player_bgmi_ownership_registry_eligible");
    expect(MIG).toMatch(/Intentional difference vs search_player_directory/);
  });

  it("R4: DB kill switch is enforced inside writers", () => {
    expect(functionBody("set_tcg_card_participation")).toContain(
      "tcg identity writes disabled",
    );
    expect(functionBody("mint_or_activate_standard_identity_card")).toContain(
      "tcg identity writes disabled",
    );
    expect(TCG_WRITE_ENFORCEMENT.applicationPreventsDirectRpc).toBe(false);
    expect(TCG_WRITE_ENFORCEMENT.databasePreventsDirectRpc).toBe(true);
    expect(typeof TCG_IDENTITY_WRITES_ENABLED).toBe("boolean");
  });

  it("R5: revokes all then grants only SELECT", () => {
    for (const table of [
      "tcg_card_participation",
      "tcg_editions",
      "tcg_player_cards",
      "tcg_identity_runtime",
    ]) {
      expect(MIG).toContain(`revoke all on table public.${table} from public`);
      expect(MIG).toContain(`revoke all on table public.${table} from anon`);
      expect(MIG).toContain(
        `revoke all on table public.${table} from authenticated`,
      );
    }
    expect(MIG).toContain(
      "grant select on table public.tcg_card_participation to authenticated",
    );
    expect(MIG).toContain(
      "grant select on table public.tcg_editions to anon, authenticated",
    );
    expect(MIG).toContain(
      "grant select on table public.tcg_player_cards to authenticated",
    );
    expect(MIG).not.toMatch(
      /grant (insert|update|delete) on table public\.tcg_/i,
    );
  });

  it("does not widen the frozen public projection", () => {
    expect([...PUBLIC_PROJECTION_COLUMNS]).toHaveLength(12);
    // Comment may mention search_player_directory as an intentional non-goal;
    // assert we do not redefine directory/handle RPCs or alter profiles.
    expect(MIG).not.toMatch(
      /create or replace function public\.search_player_directory/i,
    );
    expect(MIG).not.toMatch(
      /create or replace function public\.get_player_by_handle/,
    );
    expect(MIG).not.toMatch(/alter table public\.player_profiles/i);
  });

  it("DEFINER RPCs use empty search_path", () => {
    for (const fn of [
      "set_tcg_card_participation",
      "mint_or_activate_standard_identity_card",
      "get_own_tcg_card_state",
      "get_public_tcg_identity_card",
    ]) {
      const body = functionBody(fn);
      expect(body).toContain("security definer");
      expect(body).toContain("set search_path = ''");
    }
  });
});
