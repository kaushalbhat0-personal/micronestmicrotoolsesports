// Static SQL security regression for organiser verification migration.
// Does not connect to remote DB. Asserts remediation invariants in migration text.

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ORGANIZER_WRITES_ENABLED } from "@/features/organizers/server/organizer-writer";
import { findTransition } from "@/features/organizers/domain/permissions";

const MIG = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261130100001_organiser_verification_discord.sql"),
  "utf8",
);

function functionBody(fnName: string): string {
  const marker = `create or replace function public.${fnName}`;
  const start = MIG.indexOf(marker);
  expect(start, fnName).toBeGreaterThanOrEqual(0);
  const next = MIG.indexOf("create or replace function public.", start + marker.length);
  return next === -1 ? MIG.slice(start) : MIG.slice(start, next);
}

describe("verification SQL security remediation", () => {
  it("valid request path locks organiser and prevents duplicates", () => {
    const body = functionBody("request_organizer_verification");
    expect(body).toContain("for update");
    expect(body).toContain("duplicate pending verification");
    expect(body).toContain("member_role not in ('owner', 'admin')");
    expect(body).toContain("resolve_verification_actor_id");
  });

  it("unauthorised request attempts fail closed in SQL", () => {
    const body = functionBody("request_organizer_verification");
    expect(body).toContain("raise exception 'forbidden'");
    expect(body).toContain("resolve_verification_actor_id");
    expect(MIG).toContain("raise exception 'not authenticated'");
    expect(MIG).toContain("raise exception 'app user required'");
  });

  it("approval and rejection require expected status and concurrent-safe updates", () => {
    const body = functionBody("decide_organizer_verification");
    expect(body).toContain("p_decision = 'approve'");
    expect(body).toContain("p_decision = 'reject'");
    expect(body).toContain("and c.status in ('submitted', 'under_review')");
    expect(body).toContain("concurrent decision conflict");
  });

  it("rejection without reason is rejected", () => {
    const body = functionBody("decide_organizer_verification");
    expect(body).toContain("p_decision in ('reject', 'revoke')");
    expect(body).toContain("raise exception 'reason required'");
  });

  it("valid revocation requires active confirmed case and organiser trust", () => {
    const body = functionBody("decide_organizer_verification");
    expect(body).toContain("organiser is not currently verified");
    expect(body).toContain("case is not the active confirmed verification");
    expect(body).toContain("stale verification case");
    expect(body).toContain("and trust_state = 'confirmed'");
    expect(body).toContain("and c.status = 'confirmed'");
  });

  it("under_review organiser trust update raises concurrency conflict on zero rows", () => {
    const body = functionBody("decide_organizer_verification");
    expect(body).toContain("trust_state in ('submitted', 'under_review')");
    // After the under_review org update, row_count must be checked.
    const underReviewBlock = body.slice(
      body.indexOf("p_decision = 'under_review'"),
      body.indexOf("p_decision = 'approve'"),
    );
    expect(underReviewBlock).toContain("get diagnostics updated_rows = row_count");
    expect(underReviewBlock.match(/concurrent decision conflict/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("non-admin cannot succeed on admin review RPCs", () => {
    for (const fn of [
      "list_pending_organizer_verifications",
      "list_confirmed_organizer_verifications",
      "decide_organizer_verification",
      "list_organizer_verification_decisions",
    ]) {
      const body = functionBody(fn);
      expect(body, fn).toContain("is_super_admin()");
      expect(body, fn).toContain("raise exception 'forbidden'");
    }
  });

  it("self-review is prevented", () => {
    const body = functionBody("decide_organizer_verification");
    expect(body).toContain("cannot review own case");
    expect(body).toContain("submitted_by = actor");
  });

  it("decision history is admin-only via RLS policy and RPC gate", () => {
    expect(MIG).toContain("organizer_verification_decisions_admin_select");
    expect(MIG).toContain("using (public.is_super_admin())");
    const body = functionBody("list_organizer_verification_decisions");
    expect(body).toContain("is_super_admin()");
  });

  it("trust guard blocks ordinary members and allows only submit exception", () => {
    const body = functionBody("prevent_unprivileged_trust_change");
    expect(body).toContain("is_super_admin()");
    expect(body).toContain("NEW.trust_state = 'submitted'");
    expect(body).toContain("role in ('owner', 'admin')");
    expect(body).toContain("organizers.trust_state changes require moderator authority");
    expect(MIG).toContain("create trigger trg_organizers_trust_guard");
  });

  it("does not enable tournament publishing", () => {
    expect(ORGANIZER_WRITES_ENABLED).toBe(false);
    expect(findTransition("submitted", "published")?.disabledReason).not.toBeNull();
  });
});
