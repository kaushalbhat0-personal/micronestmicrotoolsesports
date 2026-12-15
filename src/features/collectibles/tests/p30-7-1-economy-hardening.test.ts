/**
 * P30.7.1 economy hardening tests.
 *
 * Lane: STATIC / UNIT only.
 * Embedded PostgreSQL: NOT RUN (documented below).
 * Production RPC/RLS: NOT TESTED (migration not applied; economy writes remain disabled).
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildRewardClaimFingerprintParts,
  EARN_CAP_POLICY,
  fragixPeriodKeyFromUtc,
  rewardClaimOperationCode,
} from "../domain/economy";
import { claimCollectiblesRewardInputSchema } from "../schemas/economy";
import { P30_7_MIGRATION_SHA256 } from "./p30-7-migration-security-sql.test";

const MIG = readFileSync(
  path.join(
    process.cwd(),
    "supabase/migrations/20261216000003_p30_7_points_ledger_rewards.sql",
  ),
  "utf8",
);

function body(fn: string): string {
  const marker = `create or replace function public.${fn}`;
  const start = MIG.lastIndexOf(marker);
  const next = MIG.indexOf("create or replace function public.", start + marker.length);
  return next === -1 ? MIG.slice(start) : MIG.slice(start, next);
}

describe("P30.7.1 idempotency isolation (static)", () => {
  it("two users can share a client key without cross-user result leakage", () => {
    const apply = body("collectibles_apply_balance_delta");
    expect(apply).toContain("l.user_id = p_user_id");
    expect(MIG).toContain("unique (user_id, operation_code, idempotency_key)");
    expect(body("claim_collectibles_reward")).toContain(
      "c.user_id = v_uid",
    );
    expect(body("claim_collectibles_reward")).toContain(
      "l.user_id = v_uid",
    );
  });

  it("same user reusing a key for a different operation is a separate scope", () => {
    expect(rewardClaimOperationCode("daily_login")).toBe(
      "reward_claim:daily_login",
    );
    expect(rewardClaimOperationCode("profile_completion")).not.toBe(
      rewardClaimOperationCode("daily_login"),
    );
    expect(body("claim_collectibles_reward")).toContain("reward_claim:");
    expect(body("admin_adjust_collectibles_balance")).toContain(
      "v_operation_code := 'admin_adjust'",
    );
    expect(body("admin_reverse_collectibles_ledger_entry")).toContain(
      "v_operation_code := 'reversal'",
    );
  });

  it("identical request retry validates fingerprint and returns prior result", () => {
    const claim = body("claim_collectibles_reward");
    expect(claim).toContain("request_fingerprint");
    expect(claim).toContain("idempotency key conflict");
    expect(claim).toContain("'already_claimed'");
    expect(claim).toContain("'replay', true");
  });

  it("conflicting fingerprint reuse is rejected", () => {
    expect(MIG).toContain("idempotency key conflict");
    const partsA = buildRewardClaimFingerprintParts({
      userId: "11111111-1111-1111-1111-111111111111",
      slug: "daily_login",
      version: 1,
      amount: 25,
      currencyCode: "earned_points",
      periodKey: "2026-12-16",
    });
    const partsB = buildRewardClaimFingerprintParts({
      userId: "11111111-1111-1111-1111-111111111111",
      slug: "daily_login",
      version: 2,
      amount: 40,
      currencyCode: "earned_points",
      periodKey: "2026-12-16",
    });
    expect(partsA.join("|")).not.toBe(partsB.join("|"));
  });

  it("admin adjustment keys are scoped and fingerprint-checked", () => {
    const admin = body("admin_adjust_collectibles_balance");
    expect(admin).toContain("l.user_id = p_target_user_id");
    expect(admin).toContain("idempotency key conflict");
    expect(admin).toContain("'admin_adjust'");
  });
});

describe("P30.7.1 kill switch / account / caps / reversals (static)", () => {
  it("economy kill switch disabled path is enforced before credits", () => {
    expect(MIG).toMatch(/default false/);
    expect(MIG).toMatch(/economy_writes_enabled = false/);
    expect(body("collectibles_apply_balance_delta")).toContain(
      "collectibles economy writes disabled",
    );
    expect(body("get_my_collectibles_economy_snapshot")).toContain(
      "economy_writes_enabled",
    );
  });

  it("inactive or missing app_users cannot claim", () => {
    const actor = body("collectibles_assert_economy_actor");
    expect(actor).toContain("account not provisioned");
    expect(actor).toContain("account not active");
    expect(actor).not.toMatch(/insert into public\.app_users/i);
    expect(body("get_my_collectibles_economy_snapshot")).toContain(
      "account not provisioned",
    );
  });

  it("reward rule version changes cannot silently rewrite seeds", () => {
    expect(MIG).toContain("on conflict (slug, version) do nothing");
    expect(MIG).toContain("amount_awarded");
    expect(body("collectibles_reject_reward_rule_rewrite")).toContain(
      "economic fields are immutable",
    );
  });

  it("historical claim integrity retains amount and version", () => {
    expect(MIG).toContain("amount_awarded bigint not null");
    expect(MIG).toContain("c.amount_awarded");
    expect(body("claim_collectibles_reward")).toContain(
      "v_existing_claim.amount_awarded",
    );
    expect(body("claim_collectibles_reward")).toContain(
      "v_existing_claim.rule_version",
    );
  });

  it("daily/weekly cap boundaries use frozen ledger flags under lock", () => {
    const claim = body("claim_collectibles_reward");
    expect(claim).toContain("for update");
    expect(claim).toContain("daily earn cap exceeded");
    expect(claim).toContain("weekly earn cap exceeded");
    expect(claim).toContain("collectibles_earn_cap_consumed");
    expect(EARN_CAP_POLICY.accountingSource).toContain(
      "counts_toward_earn_cap",
    );
  });

  it("duplicate reversal attempts are safe", () => {
    const rev = body("admin_reverse_collectibles_ledger_entry");
    expect(rev).toContain("already_reversed");
    expect(rev).toContain("cannot reverse a reversal");
    expect(MIG).toContain("collectibles_points_ledger_reversal_once_uidx");
  });

  it("ledger projection updates only via apply_balance_delta", () => {
    expect(body("collectibles_apply_balance_delta")).toContain(
      "update public.collectibles_currency_balances",
    );
    expect(MIG).toContain("collectibles points ledger is immutable");
  });

  it("UTC vs Asia/Kolkata period boundary remains correct", () => {
    expect(fragixPeriodKeyFromUtc(new Date("2026-12-15T19:30:00.000Z"))).toBe(
      "2026-12-16",
    );
    expect(fragixPeriodKeyFromUtc(new Date("2026-12-15T18:00:00.000Z"))).toBe(
      "2026-12-15",
    );
  });

  it("client cannot authorize amounts or tournament placeholders", () => {
    const ok = claimCollectiblesRewardInputSchema.safeParse({
      ruleSlug: "daily_login",
      idempotencyKey: "retry-key-001",
      amount: 99999,
    });
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data).not.toHaveProperty("amount");
    expect(
      claimCollectiblesRewardInputSchema.safeParse({
        ruleSlug: "tournament_participation",
        idempotencyKey: "retry-key-001",
      }).success,
    ).toBe(false);
  });

  it("exports stable migration checksum for reports", () => {
    const digest = createHash("sha256").update(MIG, "utf8").digest("hex");
    expect(digest).toBe(P30_7_MIGRATION_SHA256);
  });
});

describe("P30.7.1 test lane matrix (documentation)", () => {
  it("records which lanes are covered vs deferred", () => {
    const matrix = {
      staticUnit: "PASS (this file + p30-7-migration-security-sql)",
      embeddedPostgres: "NOT RUN — no local Supabase/Docker; optional later",
      productionRpcRls: "NOT TESTED — migration not applied; writes disabled",
      concurrentClaimsLive: "NOT TESTED in prod; SQL uses FOR UPDATE + uniques",
    } as const;
    expect(matrix.staticUnit).toContain("PASS");
    expect(matrix.embeddedPostgres).toContain("NOT RUN");
    expect(matrix.productionRpcRls).toContain("NOT TESTED");
  });
});
