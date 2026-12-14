import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BGMI_OWNERSHIP_RATE_LIMITS } from "../schemas/bgmi-ownership";

const sql = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261207000001_p29_2_privacy_authorization.sql"),
  "utf8",
);
const service = readFileSync(
  path.join(process.cwd(), "src/features/player-profile/server/bgmi-ownership/service.ts"),
  "utf8",
);

describe("P29.2 ownership rate-limit contract", () => {
  it("keeps the existing thresholds", () => {
    expect(BGMI_OWNERSHIP_RATE_LIMITS.create_case).toEqual({ limit: 5, windowSeconds: 3600 });
    expect(BGMI_OWNERSHIP_RATE_LIMITS.upload).toEqual({ limit: 10, windowSeconds: 900 });
    expect(BGMI_OWNERSHIP_RATE_LIMITS.submit).toEqual({ limit: 5, windowSeconds: 3600 });
    expect(BGMI_OWNERSHIP_RATE_LIMITS.withdraw).toEqual({ limit: 20, windowSeconds: 3600 });
    expect(BGMI_OWNERSHIP_RATE_LIMITS.signed_url).toEqual({ limit: 30, windowSeconds: 900 });
    expect(sql).toContain("v_limit := 5");
    expect(sql).toContain("v_window := 3600");
    expect(sql).toContain("v_limit := 10");
    expect(sql).toContain("v_window := 900");
    expect(sql).toContain("v_limit := 20");
    expect(sql).toContain("v_limit := 30");
  });

  it("ignores caller-supplied limits and serializes concurrent checks", () => {
    expect(sql).toContain("Caller-supplied p_limit / p_window_seconds are ignored");
    expect(sql).toContain("pg_advisory_xact_lock");
    expect(sql).toContain("rate limit exceeded");
  });

  it("enforces create, upload, submit and withdraw inside the database", () => {
    expect(sql).toContain("trg_bgmi_ownership_rate_limit_create_case");
    expect(sql).toContain("trg_bgmi_ownership_rate_limit_upload");
    expect(sql).toContain(
      "revoke all on function public.tg_bgmi_ownership_rate_limit_create_case() from public, anon, authenticated",
    );
    expect(sql).toContain("perform public.assert_bgmi_ownership_rate_limit('submit', 5, 3600)");
    expect(sql).toContain("perform public.assert_bgmi_ownership_rate_limit('withdraw', 20, 3600)");
  });

  it("keeps rate-event rows unreadable to clients", () => {
    expect(sql).toContain(
      "revoke all on table public.player_bgmi_ownership_rate_events from public, anon, authenticated",
    );
  });

  it("does not pre-consume create/upload/submit/withdraw limits in the app path", () => {
    expect(service).not.toContain('assertBgmiOwnershipRateLimit(client, "create_case")');
    expect(service).not.toContain('assertBgmiOwnershipRateLimit(client, "upload")');
    expect(service).not.toContain('assertBgmiOwnershipRateLimit(client, "submit")');
    expect(service).not.toContain('assertBgmiOwnershipRateLimit(client, "withdraw")');
    expect(service).toContain('assertBgmiOwnershipRateLimit(client, "signed_url")');
  });
});
