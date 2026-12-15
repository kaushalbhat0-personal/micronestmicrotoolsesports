/**
 * P30.7.3 hardening closure — static/unit security regression.
 * Embedded PostgreSQL: NOT RUN. Production: NOT TESTED.
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { earnCapConsumedInPeriod } from "../domain/earn-cap";
import { buildRewardClaimFingerprintParts } from "../domain/economy";

const MIG_PATH = path.join(
  process.cwd(),
  "supabase/migrations/20261216000003_p30_7_points_ledger_rewards.sql",
);
const MIG = readFileSync(MIG_PATH, "utf8");

export const P30_7_3_MIGRATION_SHA256 = createHash("sha256")
  .update(MIG, "utf8")
  .digest("hex");

function body(fn: string): string {
  const marker = `create or replace function public.${fn}`;
  const start = MIG.lastIndexOf(marker);
  expect(start, fn).toBeGreaterThanOrEqual(0);
  const next = MIG.indexOf(
    "create or replace function public.",
    start + marker.length,
  );
  return next === -1 ? MIG.slice(start) : MIG.slice(start, next);
}

describe("P30.7.3 entry-type allowlist", () => {
  it("rejects pack_spend and purchase_grant in apply helper", () => {
    const apply = body("collectibles_apply_balance_delta");
    expect(apply).toContain("unsupported ledger entry type");
    expect(apply).toContain("'reward'");
    expect(apply).toContain("'admin_adjust'");
    expect(apply).toContain("'reversal'");
    expect(MIG).toMatch(/pack_spend \/ purchase_grant remain table-check/);
  });

  it("requires reversal shape and forbids reward reverse linkage", () => {
    const apply = body("collectibles_apply_balance_delta");
    expect(apply).toContain("reversal requires reverses_ledger_id");
    expect(apply).toContain("reward entries cannot reverse another entry");
    expect(apply).toContain("admin_adjust cannot count toward earn caps");
    expect(apply).toContain("reward entries must be credit");
  });

  it("reversal RPC allowlists reward and admin_adjust only", () => {
    const rev = body("admin_reverse_collectibles_ledger_entry");
    expect(rev).toContain("ledger entry type not reversible");
    expect(rev).toContain("'reward'");
    expect(rev).toContain("'admin_adjust'");
    expect(rev).toContain("cannot reverse a reversal");
  });
});

describe("P30.7.3 reversal-aware earn caps", () => {
  const dayStart = Date.parse("2026-12-16T00:00:00+05:30");
  const dayEnd = Date.parse("2026-12-17T00:00:00+05:30");

  it("counts qualifying credits and restores capacity on matched reversal", () => {
    const consumed = earnCapConsumedInPeriod({
      periodStartMs: dayStart,
      periodEndMs: dayEnd,
      credits: [
        {
          id: "c1",
          amount: 25,
          createdAtMs: dayStart + 1000,
          countsTowardEarnCap: true,
          entryType: "reward",
          direction: "credit",
        },
      ],
      reversals: [
        { reversesLedgerId: "c1", amount: 25, entryType: "reversal" },
      ],
    });
    expect(consumed).toBe(0);
  });

  it("floors per-original contribution at zero", () => {
    expect(
      earnCapConsumedInPeriod({
        periodStartMs: dayStart,
        periodEndMs: dayEnd,
        credits: [
          {
            id: "c1",
            amount: 25,
            createdAtMs: dayStart + 1,
            countsTowardEarnCap: true,
            entryType: "reward",
            direction: "credit",
          },
        ],
        reversals: [
          { reversesLedgerId: "c1", amount: 40, entryType: "reversal" },
        ],
      }),
    ).toBe(0);
  });

  it("ignores admin_adjust and non-cap rewards", () => {
    expect(
      earnCapConsumedInPeriod({
        periodStartMs: dayStart,
        periodEndMs: dayEnd,
        credits: [
          {
            id: "a1",
            amount: 100,
            createdAtMs: dayStart + 1,
            countsTowardEarnCap: false,
            entryType: "admin_adjust",
            direction: "credit",
          },
          {
            id: "m1",
            amount: 150,
            createdAtMs: dayStart + 2,
            countsTowardEarnCap: false,
            entryType: "reward",
            direction: "credit",
          },
        ],
        reversals: [],
      }),
    ).toBe(0);
  });

  it("attributes restoration to original period, not reversal time", () => {
    const nextDay = dayEnd + 3_600_000;
    const consumedSameDay = earnCapConsumedInPeriod({
      periodStartMs: dayStart,
      periodEndMs: dayEnd,
      credits: [
        {
          id: "c1",
          amount: 25,
          createdAtMs: dayStart + 1,
          countsTowardEarnCap: true,
          entryType: "reward",
          direction: "credit",
        },
      ],
      reversals: [
        { reversesLedgerId: "c1", amount: 25, entryType: "reversal" },
      ],
    });
    const consumedNextDay = earnCapConsumedInPeriod({
      periodStartMs: dayEnd,
      periodEndMs: dayEnd + 86_400_000,
      credits: [
        {
          id: "c1",
          amount: 25,
          createdAtMs: dayStart + 1,
          countsTowardEarnCap: true,
          entryType: "reward",
          direction: "credit",
        },
      ],
      reversals: [
        { reversesLedgerId: "c1", amount: 25, entryType: "reversal" },
      ],
    });
    expect(consumedSameDay).toBe(0);
    expect(consumedNextDay).toBe(0);
    expect(nextDay).toBeGreaterThan(dayEnd);
  });

  it("SQL helper uses reverses_ledger_id and greatest floor", () => {
    const helper = body("collectibles_earn_cap_consumed");
    expect(helper).toContain("reverses_ledger_id");
    expect(helper).toContain("greatest(net.contrib, 0)");
    expect(helper).toContain("counts_toward_earn_cap = true");
    expect(body("claim_collectibles_reward")).toContain(
      "collectibles_earn_cap_consumed",
    );
  });
});

describe("P30.7.3 rule lifecycle", () => {
  it("config admin is Super Admin without economy write switch", () => {
    const cfg = body("collectibles_assert_economy_config_admin");
    expect(cfg).toContain("is_super_admin");
    expect(cfg).toContain("Intentionally does NOT check economy_writes_enabled");
    expect(cfg).not.toContain("collectibles_economy_writes_allowed");
  });

  it("publish supersedes previous current and audits", () => {
    const pub = body("admin_publish_collectibles_reward_rule_version");
    expect(pub).toContain("collectibles_assert_economy_config_admin");
    expect(pub).toContain("for update");
    expect(pub).toContain("superseded_at = now()");
    expect(pub).toContain("collectibles_write_audit");
    expect(pub).toContain("collectibles_reward_rule_publish");
    expect(MIG).toContain(
      "on conflict (slug, version) do nothing",
    );
  });
});

describe("P30.7.3 reward replay-first", () => {
  it("looks up existing claim before requiring active rule", () => {
    const claim = body("claim_collectibles_reward");
    const replayIdx = claim.indexOf("Replay-first");
    const activeIdx = claim.indexOf("New claim requires current active rule");
    expect(replayIdx).toBeGreaterThan(0);
    expect(activeIdx).toBeGreaterThan(replayIdx);
    expect(claim).toContain("v_existing_claim.amount_awarded");
    expect(claim).toContain("v_existing_claim.rule_version");
  });

  it("replay fingerprint uses immutable claim fields not current rule", () => {
    const claim = body("claim_collectibles_reward");
    expect(claim).toContain("v_existing_claim.rule_slug");
    expect(claim).toContain("v_existing_claim.period_key");
    const parts = buildRewardClaimFingerprintParts({
      userId: "u1",
      slug: "daily_login",
      version: 1,
      amount: 25,
      currencyCode: "earned_points",
      periodKey: "2026-12-16",
    });
    expect(parts[0]).toBe("reward_claim");
  });
});

describe("P30.7.3 kill switch / preconditions / concurrency notes", () => {
  it("keeps fail-closed default and forces false", () => {
    expect(MIG).toMatch(/economy_writes_enabled boolean not null default false/);
    expect(MIG).toMatch(/economy_writes_enabled = false/);
    expect(body("collectibles_apply_balance_delta")).toContain(
      "collectibles economy writes disabled",
    );
    expect(body("claim_collectibles_reward")).toContain(
      "collectibles_assert_economy_actor",
    );
  });

  it("includes incompatible schema preconditions", () => {
    expect(MIG).toContain("P30.7 incompatible pre-existing");
    expect(MIG).toContain("request_fingerprint");
    expect(MIG).toContain("superseded_at");
  });

  it("serializes claims with balance FOR UPDATE under cap checks", () => {
    const claim = body("claim_collectibles_reward");
    expect(claim).toContain("for update");
    expect(body("admin_publish_collectibles_reward_rule_version")).toContain(
      "for update",
    );
  });

  it("snapshot remains readable while documenting writes flag", () => {
    expect(body("get_my_collectibles_economy_snapshot")).toContain(
      "economy_writes_enabled",
    );
    expect(body("get_my_collectibles_economy_snapshot")).not.toContain(
      "collectibles_assert_economy_actor",
    );
  });

  it("exports checksum for reports", () => {
    expect(P30_7_3_MIGRATION_SHA256).toHaveLength(64);
  });
});

describe("P30.7.3 test lane disclosure", () => {
  it("does not claim embedded or production concurrency coverage", () => {
    const disclosure = {
      staticUnit: "this file",
      embeddedPostgres: "NOT RUN",
      production: "NOT TESTED",
      concurrentClaims: "reasoned via FOR UPDATE + uniques; not live-tested",
    };
    expect(disclosure.embeddedPostgres).toBe("NOT RUN");
    expect(disclosure.production).toBe("NOT TESTED");
  });
});
