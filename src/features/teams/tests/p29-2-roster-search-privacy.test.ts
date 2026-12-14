import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const sql = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261207000001_p29_2_privacy_authorization.sql"),
  "utf8",
);

describe("P29.2 roster search privacy contract", () => {
  it("requires discoverability and completeness at the database boundary", () => {
    expect(sql).toContain("p.is_discoverable = true");
    expect(sql).toContain("public.player_profile_is_complete(p.user_id)");
    expect(sql).toContain("au.status = 'active'");
  });

  it("escapes LIKE wildcards and keeps private fields out of the result", () => {
    const searchFn = sql.slice(
      sql.indexOf("create or replace function public.search_fragix_players_for_roster"),
      sql.indexOf("comment on function public.search_fragix_players_for_roster"),
    );
    expect(searchFn).toContain("escape '\\'");
    expect(searchFn).toContain("p.handle");
    expect(searchFn).toContain("p.display_name");
    expect(searchFn).not.toMatch(/game_user_id|avatar_path|bio|is_discoverable = false/);
    expect(searchFn).toContain("p.is_discoverable = true");
  });

  it("denies anonymous execute and keeps member roster listing unchanged", () => {
    expect(sql).toContain(
      "revoke all on function public.search_fragix_players_for_roster(text) from anon",
    );
    expect(sql).not.toContain("create or replace function public.list_team_roster_public");
  });
});
