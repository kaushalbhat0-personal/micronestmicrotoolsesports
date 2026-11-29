import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const MIGRATION = resolve(
  process.cwd(),
  "supabase/migrations/20261129000003_p26_1_analytics_rpc_grant_hardening.sql",
);

const SERVICE_ROLE_ONLY = [
  "record_analytics_event",
  "assert_analytics_rate_limit",
  "purge_analytics_events_older_than",
] as const;

const UNTOUCHED = ["set_analytics_consent", "analytics_event_name_allowed"] as const;

describe("P26.1 analytics RPC grant hardening migration", () => {
  const sql = readFileSync(MIGRATION, "utf8");

  it("hardens only the three service-role ingest/purge RPCs", () => {
    for (const name of SERVICE_ROLE_ONLY) {
      expect(sql).toContain(`function public.${name}`);
      expect(sql).toMatch(
        new RegExp(
          `revoke all on function public\\.${name}[\\s\\S]*?from authenticated;`,
          "i",
        ),
      );
      expect(sql).toMatch(
        new RegExp(
          `revoke all on function public\\.${name}[\\s\\S]*?from anon;`,
          "i",
        ),
      );
      expect(sql).toMatch(
        new RegExp(
          `revoke all on function public\\.${name}[\\s\\S]*?from public;`,
          "i",
        ),
      );
      expect(sql).toMatch(
        new RegExp(
          `grant execute on function public\\.${name}[\\s\\S]*?to service_role;`,
          "i",
        ),
      );
    }
  });

  it("does not revoke or redefine consent / allowlist helpers", () => {
    for (const name of UNTOUCHED) {
      expect(sql).not.toContain(`function public.${name}`);
    }
    expect(sql.toLowerCase()).not.toContain("create or replace function");
    expect(sql.toLowerCase()).not.toContain("create table");
    expect(sql.toLowerCase()).not.toContain("alter table");
    expect(sql.toLowerCase()).not.toContain("create policy");
    expect(sql.toLowerCase()).not.toContain("drop ");
  });

  it("pins production identity argument types for record_analytics_event", () => {
    expect(sql).toContain(
      "text, smallint, timestamp with time zone, uuid, uuid, uuid, jsonb, text",
    );
    expect(sql).toContain("assert_analytics_rate_limit(text, integer, integer)");
    expect(sql).toContain("purge_analytics_events_older_than(integer)");
  });
});
