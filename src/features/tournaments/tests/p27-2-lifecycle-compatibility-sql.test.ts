/**
 * P27.2-A.1 lifecycle compatibility — STATIC migration text analysis only.
 *
 * These tests do NOT execute PostgreSQL. They prove the migration chain
 * (P9 → P13 → P27.2) is textually compatible so moderation RPCs are not
 * blocked by the superseded P9 blocklist. Runtime trigger+validator proofs
 * require an authorized integration harness or post-apply smoke.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ORGANIZER_WRITES_ENABLED } from "@/features/organizers/server/organizer-writer";
import { TOURNAMENT_WRITES_ENABLED } from "@/features/tournaments/server/tournament-writer";
import { MODERATION_WRITES_ENABLED } from "@/features/moderation/server/report-writer";

const MIG_DIR = path.join(process.cwd(), "supabase/migrations");
const P9 = readFileSync(path.join(MIG_DIR, "20261112000006_p9_tournament_link.sql"), "utf8");
const P13 = readFileSync(path.join(MIG_DIR, "20261113000005_p13_activation.sql"), "utf8");
const P272 = readFileSync(
  path.join(MIG_DIR, "20261130120001_p27_2_moderated_tournament_rpcs.sql"),
  "utf8",
);
const P272_RESUBMIT = readFileSync(
  path.join(MIG_DIR, "20261201000001_p27_2_withdrawn_resubmit.sql"),
  "utf8",
);

function lastFunctionBody(source: string, fnName: string): string {
  const marker = `create or replace function public.${fnName}`;
  const start = source.lastIndexOf(marker);
  expect(start, `${fnName} in source`).toBeGreaterThanOrEqual(0);
  const next = source.indexOf("create or replace function public.", start + marker.length);
  return next === -1 ? source.slice(start) : source.slice(start, next);
}

describe("P27.2-A.1 lifecycle compatibility (static)", () => {
  it("keeps write flags false", () => {
    expect(ORGANIZER_WRITES_ENABLED).toBe(false);
    expect(TOURNAMENT_WRITES_ENABLED).toBe(false);
    expect(MODERATION_WRITES_ENABLED).toBe(false);
  });

  it("P9 historically blocked moderator transitions unconditionally", () => {
    const body = lastFunctionBody(P9, "enforce_tournament_lifecycle");
    expect(body).toContain(
      "raise exception 'publishing a submitted tournament requires approved moderator authority'",
    );
    expect(body).toContain(
      "raise exception 'returning a submission requires approved moderator authority'",
    );
    expect(body).toContain(
      "raise exception 're-publication requires approved moderator authority'",
    );
    // P9 block path has no validator call.
    expect(body).not.toContain("tournament_review_approval_valid");
  });

  it("P13 replaces enforce_tournament_lifecycle and permits moderated transitions with validator", () => {
    expect(P13).toContain("Replaces P9 file-06 enforce_tournament_lifecycle");
    const body = lastFunctionBody(P13, "enforce_tournament_lifecycle");
    expect(body).toContain("set search_path = ''");
    expect(body).toContain("security invoker");

    // Organiser paths
    expect(body).toContain("OLD.lifecycle = 'draft' and NEW.lifecycle = 'submitted'");
    expect(body).toContain("NEW.submission_version := OLD.submission_version + 1");
    expect(body).toContain("OLD.lifecycle = 'published' and NEW.lifecycle = 'unpublished'");

    // Moderator paths — allow when super admin + validator
    expect(body).toContain("OLD.lifecycle = 'submitted' and NEW.lifecycle = 'published'");
    expect(body).toContain("OLD.lifecycle = 'submitted' and NEW.lifecycle = 'draft'");
    expect(body).toContain("OLD.lifecycle = 'unpublished' and NEW.lifecycle = 'published'");
    expect(body).toContain("public.is_super_admin()");
    expect(body).toContain("public.tournament_review_approval_valid");
    expect(body).toContain("'publish'");
    expect(body).toContain("'return_to_draft'");
    expect(body).toContain("'republish'");
  });

  it("P27.2 base RPCs do not redefine the lifecycle trigger (P13 until withdrawn-resubmit)", () => {
    expect(P272).not.toContain("create or replace function public.enforce_tournament_lifecycle");
    expect(P272).not.toContain("trg_tournaments_lifecycle");
  });

  it("withdrawn resubmit migration allows unpublished→submitted and updates submit RPC", () => {
    const lifecycle = lastFunctionBody(P272_RESUBMIT, "enforce_tournament_lifecycle");
    expect(lifecycle).toContain("OLD.lifecycle = 'unpublished' and NEW.lifecycle = 'submitted'");
    expect(lifecycle).toContain("NEW.submission_version := OLD.submission_version + 1");
    expect(lifecycle).toContain("OLD.lifecycle = 'unpublished' and NEW.lifecycle = 'published'");

    const submit = lastFunctionBody(P272_RESUBMIT, "submit_tournament_for_review");
    expect(submit).toContain("lifecycle not in ('draft', 'unpublished')");
    expect(submit).toContain("and t.lifecycle in ('draft', 'unpublished')");
    expect(submit).toContain("security definer");
    expect(submit).toContain("set search_path = ''");
  });

  it("P27.2 decide inserts moderation_decisions before lifecycle UPDATE", () => {
    const body = lastFunctionBody(P272, "decide_tournament_moderation");
    const insertAt = body.indexOf("insert into public.moderation_decisions");
    const updateAt = body.indexOf("update public.tournaments");
    expect(insertAt).toBeGreaterThanOrEqual(0);
    expect(updateAt).toBeGreaterThan(insertAt);
    expect(body).toContain("cannot review own tournament");
    expect(body).toContain("reason required");
    expect(body).toContain("concurrent decision conflict");
  });

  it("P27.2 validator supports NULL binding for return_to_draft and latest reviewer match", () => {
    const body = lastFunctionBody(P272, "tournament_review_approval_valid");
    expect(body).toContain("order by d.created_at desc");
    expect(body).toContain("d.reviewer_id = (select auth.uid())");
    expect(body).toContain("latest.submission_version is null");
    expect(body).toContain("p_decision in ('publish', 'republish')");
    expect(body).toContain("organizer_members");
  });

  it("organiser withdraw is published→unpublished without requiring approval validator", () => {
    const withdraw = lastFunctionBody(P272, "withdraw_tournament");
    expect(withdraw).toContain("lifecycle = 'unpublished'");
    expect(withdraw).toContain("and t.lifecycle = 'published'");
    expect(withdraw).toContain("reason required");
    expect(withdraw).toContain("member_role not in ('owner', 'admin')");
    expect(withdraw).not.toContain("tournament_review_approval_valid");

    const lifecycle = lastFunctionBody(P13, "enforce_tournament_lifecycle");
    const unpublishBlock = lifecycle.slice(
      lifecycle.indexOf("OLD.lifecycle = 'published' and NEW.lifecycle = 'unpublished'"),
      lifecycle.indexOf("Moderator-reserved transitions"),
    );
    expect(unpublishBlock).toContain("return NEW");
    expect(unpublishBlock).not.toContain("tournament_review_approval_valid");
  });

  it("submit and same-state edit paths remain organiser-reachable in P13", () => {
    const body = lastFunctionBody(P13, "enforce_tournament_lifecycle");
    expect(body).toContain("if (NEW.lifecycle = OLD.lifecycle) then");
    expect(body).toContain("return NEW");
    expect(P272).toContain("require_confirmed_organizer_writer");
    expect(lastFunctionBody(P272, "submit_tournament_for_review")).toContain(
      "duplicate submission blocked",
    );
  });

  it("public RPCs stay published-only after P27.2", () => {
    expect(lastFunctionBody(P272, "search_tournaments")).toContain("t.lifecycle = 'published'");
    expect(lastFunctionBody(P272, "get_tournament_by_slug")).toContain("t.lifecycle = 'published'");
  });
});
