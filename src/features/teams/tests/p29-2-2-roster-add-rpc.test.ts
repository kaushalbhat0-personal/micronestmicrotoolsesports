import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { addTeamRosterMemberSchema } from "@/features/teams/schemas/workspace";

const repairSql = readFileSync(
  path.join(
    process.cwd(),
    "supabase/migrations/20261207000002_p29_2_2_roster_add_rpc_repair.sql",
  ),
  "utf8",
);
const originalSql = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261129000001_p22_team_roster_member_rpcs.sql"),
  "utf8",
);
const privacySql = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261207000001_p29_2_privacy_authorization.sql"),
  "utf8",
);
const writer = readFileSync(
  path.join(process.cwd(), "src/features/teams/server/workspace-writer.ts"),
  "utf8",
);

const repairFn = repairSql.slice(
  repairSql.indexOf("create or replace function public.add_team_roster_member"),
  repairSql.indexOf("comment on function public.add_team_roster_member"),
);

describe("P29.2.2 roster add RPC repair contract", () => {
  it("keeps the existing signature, security mode, search_path, and result shape", () => {
    expect(repairFn).toContain("p_team_id uuid");
    expect(repairFn).toContain("p_member_user_id uuid");
    expect(repairFn).toContain("p_role text default 'player'");
    expect(repairFn).toContain("p_game_role text default null");
    expect(repairFn).toContain("returns table (team_id uuid, user_id uuid, role text)");
    expect(repairFn).toContain("security definer");
    expect(repairFn).toContain("set search_path = ''");
    expect(repairSql).toContain(
      "grant execute on function public.add_team_roster_member(uuid, uuid, text, text) to authenticated",
    );
    expect(repairSql).toContain(
      "revoke all on function public.add_team_roster_member(uuid, uuid, text, text) from anon",
    );
  });

  it("replaces only the ambiguous ON CONFLICT target", () => {
    expect(originalSql).toContain("on conflict (team_id, user_id) do update");
    expect(repairFn).toContain("on conflict on constraint team_members_pkey do update");
    expect(repairFn).not.toContain("on conflict (team_id, user_id)");
    expect(repairFn).toContain("where public.team_members.membership_status <> 'active'");
  });

  it("preserves session-derived captain authorization and membership checks", () => {
    expect(repairFn).toContain("v_uid uuid := auth.uid()");
    expect(repairFn).toContain("if not public.is_team_captain(p_team_id)");
    expect(repairFn).toContain("raise exception 'not authenticated'");
    expect(repairFn).toContain("raise exception 'not authorized'");
    expect(repairFn).toContain("au.status = 'active'");
    expect(repairFn).toContain("player profile required");
    expect(repairFn).toContain("already a member");
    expect(repairFn).not.toMatch(/p_owner|p_captain|client.?role/i);
  });

  it("returns only roster membership keys and leaves listing/search/privacy RPCs untouched", () => {
    expect(repairFn).toContain("select tm.team_id, tm.user_id, tm.role");
    expect(repairFn).not.toMatch(/game_user_id|avatar_path|bio|is_discoverable|email/);
    expect(repairSql).not.toContain("create or replace function public.list_team_roster_public");
    expect(repairSql).not.toContain("create or replace function public.search_fragix_players_for_roster");
    expect(repairSql).not.toContain("assert_bgmi_ownership_rate_limit");
    expect(repairSql).not.toContain("create_own_organizer");
    expect(repairSql).not.toMatch(/alter table|drop policy|create policy|storage/i);
  });

  it("keeps P29.2 search privacy and the existing add caller contract", () => {
    expect(privacySql).toContain("p.is_discoverable = true");
    expect(privacySql).toContain("public.player_profile_is_complete(p.user_id)");
    expect(writer).toContain('client.rpc("add_team_roster_member"');
    expect(writer).toContain("typeof r.team_id !== \"string\"");
    expect(writer).toContain("typeof r.user_id !== \"string\"");
    expect(writer).toContain("typeof r.role !== \"string\"");
    expect(() =>
      addTeamRosterMemberSchema.parse({
        teamId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        memberUserId: "33333333-3333-4333-8333-333333333333",
        role: "captain",
      }),
    ).toThrow();
  });
});
