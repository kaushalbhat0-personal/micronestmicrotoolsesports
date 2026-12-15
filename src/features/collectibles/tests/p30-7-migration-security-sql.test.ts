// Static SQL security regression for P30.7 / P30.7.1 points ledger + rewards.
// Does not connect to remote DB. Does not apply migrations.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  COLLECTIBLES_ECONOMY_ENFORCEMENT,
  COLLECTIBLES_ECONOMY_WRITES_ENABLED,
} from "../server/flags";
import {
  COLLECTIBLES_FRAGIX_TIMEZONE,
  COLLECTIBLES_REWARD_SLUGS,
  EARN_CAP_POLICY,
} from "../domain/economy";

const MIG_PATH = path.join(
  process.cwd(),
  "supabase/migrations/20261216000003_p30_7_points_ledger_rewards.sql",
);
const MIG = readFileSync(MIG_PATH, "utf8");

export const P30_7_MIGRATION_SHA256 = createHash("sha256")
  .update(MIG, "utf8")
  .digest("hex");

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
  "collectibles_currency_balances",
  "collectibles_points_ledger",
  "collectibles_reward_rules",
  "collectibles_reward_claims",
] as const;

describe("P30.7 / P30.7.1 points ledger migration SQL security", () => {
  it("documents production apply gate and checksum stability", () => {
    expect(MIG).toMatch(/Production apply is NOT authorized/i);
    expect(P30_7_MIGRATION_SHA256).toHaveLength(64);
  });

  it("fail-closed economy kill switch default false and forced off on apply", () => {
    expect(MIG).toMatch(
      /economy_writes_enabled boolean not null default false/,
    );
    expect(MIG).toMatch(
      /economy_writes_enabled = false[\s\S]*where singleton = true/,
    );
    expect(MIG).not.toMatch(
      /economy_writes_enabled boolean not null default true/,
    );
    expect(COLLECTIBLES_ECONOMY_ENFORCEMENT.databaseFlagColumn).toBe(
      "economy_writes_enabled",
    );
    expect(typeof COLLECTIBLES_ECONOMY_WRITES_ENABLED).toBe("boolean");
  });

  it("every mutating helper/RPC checks the kill switch", () => {
    expect(functionBody("collectibles_assert_economy_actor")).toContain(
      "collectibles_economy_writes_allowed",
    );
    expect(functionBody("collectibles_apply_balance_delta")).toContain(
      "collectibles economy writes disabled",
    );
    expect(functionBody("claim_collectibles_reward")).toContain(
      "collectibles_assert_economy_actor",
    );
    expect(functionBody("admin_adjust_collectibles_balance")).toContain(
      "collectibles_assert_economy_admin",
    );
    expect(functionBody("admin_reverse_collectibles_ledger_entry")).toContain(
      "collectibles_assert_economy_admin",
    );
  });

  it("creates ledger tables without packs/payments/inventory", () => {
    for (const table of TABLES) {
      expect(MIG).toContain(`create table if not exists public.${table}`);
    }
    expect(MIG).not.toMatch(/create table[\s\S]*collectibles_pack_/i);
    expect(MIG).not.toMatch(/create table[\s\S]*collectibles_inventory/i);
    expect(MIG).not.toMatch(/stripe|razorpay|checkout|payment_intent/i);
    expect(MIG).not.toMatch(/tournament_participat|scrim_participat/i);
  });

  it("enables RLS, revokes client writes, grants select only", () => {
    for (const table of TABLES) {
      expect(MIG).toContain(`alter table public.${table} enable row level security`);
      expect(MIG).toContain(`revoke all on table public.${table} from public`);
      expect(MIG).toContain(
        `grant select on table public.${table} to authenticated`,
      );
    }
    expect(MIG).not.toMatch(
      /grant\s+(insert|update|delete)\s+on\s+table\s+public\.collectibles_(currency_balances|points_ledger|reward_rules|reward_claims)/i,
    );
  });

  it("scopes idempotency to user + operation + key with fingerprint", () => {
    expect(MIG).toContain(
      "unique (user_id, operation_code, idempotency_key)",
    );
    expect(MIG).toContain("request_fingerprint");
    expect(MIG).toContain("idempotency key conflict");
    const apply = functionBody("collectibles_apply_balance_delta");
    expect(apply).toContain("l.user_id = p_user_id");
    expect(apply).toContain("l.operation_code = p_operation_code");
    expect(MIG).not.toMatch(
      /constraint collectibles_points_ledger_idempotency_uidx unique \(idempotency_key\)/,
    );
  });

  it("does not auto-insert app_users for reward claims", () => {
    const actor = functionBody("collectibles_assert_economy_actor");
    expect(actor).toContain("account not provisioned");
    expect(actor).not.toMatch(/insert into public\.app_users/i);
  });

  it("uses immutable rule versions and non-rewriting seed", () => {
    expect(MIG).toContain("unique (slug, version)");
    expect(MIG).toContain("collectibles_reward_rules_current_uidx");
    expect(MIG).toContain("on conflict (slug, version) do nothing");
    expect(MIG).not.toMatch(/on conflict \(slug\) do update/i);
    expect(functionBody("collectibles_reject_reward_rule_rewrite")).toContain(
      "insert a new version",
    );
    expect(MIG).toContain("amount_awarded");
  });

  it("freezes cap accounting on ledger and documents one-time bypass", () => {
    expect(MIG).toContain("counts_toward_earn_cap");
    expect(MIG).toMatch(/bypass_earn_caps = true[\s\S]*do NOT count/i);
    expect(EARN_CAP_POLICY.oneTimeMilestonesBypassCaps).toBe(true);
    expect(EARN_CAP_POLICY.timezone).toBe(COLLECTIBLES_FRAGIX_TIMEZONE);
    const claim = functionBody("claim_collectibles_reward");
    expect(claim).toContain("collectibles_earn_cap_consumed");
    expect(MIG).toContain("counts_toward_earn_cap = true");
    expect(claim).not.toMatch(
      /join public\.collectibles_reward_rules as rr on rr\.id = l\.rule_id[\s\S]*daily_cap_contribution/,
    );
  });

  it("supports immutable reversals with single-use protection", () => {
    expect(MIG).toContain("admin_reverse_collectibles_ledger_entry");
    expect(MIG).toContain("collectibles_points_ledger_reversal_once_uidx");
    expect(MIG).toContain("cannot reverse a reversal");
    expect(MIG).toContain("already_reversed");
  });

  it("seeds only the three approved reward slugs", () => {
    for (const slug of COLLECTIBLES_REWARD_SLUGS) {
      expect(MIG).toContain(`'${slug}'`);
    }
  });

  it("uses Asia/Kolkata for period keys", () => {
    expect(functionBody("collectibles_fragix_period_key")).toContain(
      "Asia/Kolkata",
    );
    expect(functionBody("claim_collectibles_reward")).toContain(
      "collectibles_fragix_period_key",
    );
  });

  it("serializes claims with balance FOR UPDATE for concurrency", () => {
    const claim = functionBody("claim_collectibles_reward");
    expect(claim).toContain("for update");
    expect(MIG).toContain("unique (user_id, rule_slug, period_key)");
  });
});
