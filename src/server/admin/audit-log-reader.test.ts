import { beforeEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";

const requireSuperAdmin = vi.fn();
const createAdminClient = vi.fn();

vi.mock("@/lib/auth/require-super-admin", () => ({
  requireSuperAdmin: (...args: unknown[]) => requireSuperAdmin(...args),
}));

vi.mock("@/server/supabase-admin", () => ({
  createAdminClient: (...args: unknown[]) => createAdminClient(...args),
}));

import {
  listAdminAuditLogs,
  parseAuditLogListParams,
  scrubAuditMetadata,
} from "./audit-log-reader";

describe("P24 audit log reader", () => {
  beforeEach(() => {
    requireSuperAdmin.mockReset();
    createAdminClient.mockReset();
    requireSuperAdmin.mockResolvedValue({ userId: "admin-1" });
  });

  it("validates pagination and action filters", () => {
    expect(parseAuditLogListParams({})).toEqual({ page: 1, pageSize: 25 });
    expect(parseAuditLogListParams({ page: "2", pageSize: "10", action: "" })).toEqual({
      page: 2,
      pageSize: 10,
    });
    expect(
      parseAuditLogListParams({ action: "bgmi_ownership.approve" }).action,
    ).toBe("bgmi_ownership.approve");
    expect(() => parseAuditLogListParams({ page: 0 })).toThrow(ZodError);
    expect(() => parseAuditLogListParams({ action: "DROP TABLE" })).toThrow(ZodError);
  });

  it("scrubs private Player ID and evidence path keys from metadata", () => {
    const scrubbed = scrubAuditMetadata({
      decision: "approved",
      player_id: "uuid-1",
      claimed_game_user_id: "5123456789",
      storage_path: "secret/path.png",
      evidence_path: "private/evidence.png",
      sha256: "abc",
    });
    expect(scrubbed).toEqual({
      decision: "approved",
      player_id: "uuid-1",
    });
    expect(JSON.stringify(scrubbed)).not.toContain("5123456789");
    expect(JSON.stringify(scrubbed)).not.toContain("secret/path");
  });

  it("denies list when requireSuperAdmin fails", async () => {
    requireSuperAdmin.mockRejectedValueOnce(new Error("Not allowed."));
    await expect(listAdminAuditLogs({} as never)).rejects.toThrow("Not allowed.");
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("projects rows without private identifiers after authorization", async () => {
    const range = vi.fn().mockResolvedValue({
      data: [
        {
          id: "log-1",
          actor_user_id: "admin-1",
          action: "bgmi_ownership.approve",
          target_type: "bgmi_ownership_case",
          target_id: "case-1",
          reason: "IDs match clearly",
          before_state: null,
          after_state: {
            decision: "approved",
            player_id: "player-1",
            claimed_game_user_id: "999",
            storage_path: "hidden.png",
          },
          created_at: "2026-11-29T00:00:00.000Z",
        },
      ],
      error: null,
      count: 1,
    });
    const order = vi.fn(() => ({ range }));
    const select = vi.fn(() => ({ order, eq: vi.fn(() => ({ order })) }));
    createAdminClient.mockReturnValue({
      from: vi.fn(() => ({ select })),
    });

    const page = await listAdminAuditLogs({} as never, { page: 1 });
    expect(page.total).toBe(1);
    expect(page.entries).toHaveLength(1);
    const entry = page.entries[0];
    expect(entry?.action).toBe("bgmi_ownership.approve");
    expect(entry?.afterEntries.some((e) => e.key === "decision")).toBe(true);
    expect(entry?.afterEntries.some((e) => e.key === "claimed_game_user_id")).toBe(false);
    expect(JSON.stringify(entry)).not.toContain("999");
    expect(JSON.stringify(entry)).not.toContain("hidden.png");
  });
});
