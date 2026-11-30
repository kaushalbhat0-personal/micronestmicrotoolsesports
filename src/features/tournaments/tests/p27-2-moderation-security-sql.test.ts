// Static SQL security regression for P27.2 moderated tournament RPCs.
// Does not connect to remote DB. Does not flip write flags.

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ORGANIZER_WRITES_ENABLED } from "@/features/organizers/server/organizer-writer";
import { TOURNAMENT_WRITES_ENABLED } from "@/features/tournaments/server/tournament-writer";
import { MODERATION_WRITES_ENABLED } from "@/features/moderation/server/report-writer";

const MIG = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261130120001_p27_2_moderated_tournament_rpcs.sql"),
  "utf8",
);
const MIG_RESUBMIT = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261201000001_p27_2_withdrawn_resubmit.sql"),
  "utf8",
);

function functionBody(fnName: string, source: string = MIG): string {
  const marker = `create or replace function public.${fnName}`;
  const start = source.lastIndexOf(marker);
  expect(start, fnName).toBeGreaterThanOrEqual(0);
  const next = source.indexOf("create or replace function public.", start + marker.length);
  return next === -1 ? source.slice(start) : source.slice(start, next);
}

describe("P27.2 moderated tournament SQL security", () => {
  it("keeps all write kill switches false", () => {
    expect(ORGANIZER_WRITES_ENABLED).toBe(false);
    expect(TOURNAMENT_WRITES_ENABLED).toBe(false);
    expect(MODERATION_WRITES_ENABLED).toBe(false);
    expect(MIG).not.toMatch(/ORGANIZER_WRITES_ENABLED\s*=\s*true/);
    expect(MIG).not.toMatch(/TOURNAMENT_WRITES_ENABLED\s*=\s*true/);
    expect(MIG).not.toMatch(/MODERATION_WRITES_ENABLED\s*=\s*true/);
  });

  it("DEFINER RPCs set empty search_path and revoke PUBLIC/anon execute", () => {
    for (const fn of [
      "create_tournament_draft",
      "update_tournament_draft",
      "submit_tournament_for_review",
      "decide_tournament_moderation",
      "withdraw_tournament",
      "list_submitted_tournaments_for_moderation",
      "list_tournament_moderation_decisions",
    ]) {
      const body = functionBody(fn);
      expect(body).toContain("security definer");
      expect(body).toContain("set search_path = ''");
      expect(MIG).toContain(`revoke all on function public.${fn}`);
      expect(MIG).toMatch(new RegExp(`revoke all on function public\\.${fn}[\\s\\S]*?from anon`));
      expect(MIG).toMatch(
        new RegExp(`grant execute on function public\\.${fn}[\\s\\S]*?to authenticated`),
      );
    }
  });

  it("helpers are not executable by authenticated clients", () => {
    expect(MIG).toContain(
      "revoke all on function public.resolve_tournament_actor_id() from authenticated",
    );
    expect(MIG).toContain(
      "revoke all on function public.require_confirmed_organizer_writer(uuid, uuid) from authenticated",
    );
    expect(MIG).toContain(
      "revoke all on function public.tournament_review_approval_valid(uuid, text, int, text, uuid) from authenticated",
    );
  });

  it("unverified organisers are denied tournament writes", () => {
    const requireBody = functionBody("require_confirmed_organizer_writer");
    expect(requireBody).toContain("organiser verification required");
    expect(requireBody).toContain("trust_state");
    expect(requireBody).toContain("'confirmed'");
    expect(requireBody).toContain("member_role not in ('owner', 'admin', 'editor')");
  });

  it("create and update require https registration URL", () => {
    expect(functionBody("create_tournament_draft")).toContain("registration url required");
    expect(functionBody("update_tournament_draft")).toContain("registration url required");
    expect(functionBody("create_tournament_draft")).toContain("^https://");
  });

  it("submit blocks non-draft/non-unpublished and concurrent duplicate submissions", () => {
    const body = functionBody("submit_tournament_for_review", MIG_RESUBMIT);
    expect(body).toContain("duplicate submission blocked");
    expect(body).toContain("lifecycle not in ('draft', 'unpublished')");
    expect(body).toContain("and t.lifecycle in ('draft', 'unpublished')");
    expect(body).toContain("concurrent submission conflict");
    expect(body).toContain("for update");
  });

  it("update only allows draft or unpublished lifecycles", () => {
    const body = functionBody("update_tournament_draft");
    expect(body).toContain("tournament not editable in current lifecycle");
    expect(body).toContain("lifecycle in ('draft', 'unpublished')");
  });

  it("decide requires super admin, reason, and blocks self-approval", () => {
    const body = functionBody("decide_tournament_moderation");
    expect(body).toContain("is_super_admin()");
    expect(body).toContain("raise exception 'forbidden'");
    expect(body).toContain("raise exception 'reason required'");
    expect(body).toContain("cannot review own tournament");
    expect(body).toContain("organizer_members");
    expect(body).toContain("concurrent decision conflict");
  });

  it("rejection returns to draft and publish/republish bind snapshot fields", () => {
    const body = functionBody("decide_tournament_moderation");
    expect(body).toContain("'return_to_draft'");
    expect(body).toContain("to_life := 'draft'");
    expect(body).toContain("tournament_content_hash");
    expect(body).toContain("published_at = coalesce");
    expect(body).toContain("insert into public.moderation_decisions");
  });

  it("approval validator uses latest decision by current reviewer and allows NULL binding", () => {
    const body = functionBody("tournament_review_approval_valid");
    expect(body).toContain("order by d.created_at desc");
    expect(body).toContain("limit 1");
    expect(body).toContain("d.reviewer_id = (select auth.uid())");
    expect(body).toContain("latest.submission_version is null");
    expect(body).toContain("p_decision in ('publish', 'republish')");
  });

  it("withdraw requires owner/admin, published state, and reason", () => {
    const body = functionBody("withdraw_tournament");
    expect(body).toContain("reason required");
    expect(body).toContain("member_role not in ('owner', 'admin')");
    expect(body).toContain("tournament is not published");
    expect(body).toContain("lifecycle = 'unpublished'");
  });

  it("public RPCs remain published-only and derive verified from trust_state", () => {
    const search = functionBody("search_tournaments");
    const detail = functionBody("get_tournament_by_slug");
    expect(search).toContain("t.lifecycle = 'published'");
    expect(detail).toContain("t.lifecycle = 'published'");
    expect(search).toContain("trust_state = 'confirmed'");
    expect(detail).toContain("trust_state = 'confirmed'");
  });

  it("does not grant moderation_decisions INSERT/UPDATE/DELETE to authenticated", () => {
    expect(MIG).toContain("grant select on table public.moderation_decisions to authenticated");
    expect(MIG).not.toMatch(/grant\s+(insert|update|delete)\b[\s\S]*moderation_decisions/i);
  });

  it("moderation queue list is super-admin only", () => {
    const body = functionBody("list_submitted_tournaments_for_moderation");
    expect(body).toContain("is_super_admin()");
    expect(body).toContain("lifecycle = 'submitted'");
  });
});
