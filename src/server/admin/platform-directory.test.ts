import { beforeEach, describe, expect, it, vi } from "vitest";

const requireSuperAdmin = vi.fn();
const createAdminClient = vi.fn();

vi.mock("@/lib/auth/require-super-admin", () => ({
  requireSuperAdmin: (...args: unknown[]) => requireSuperAdmin(...args),
}));

vi.mock("@/server/supabase-admin", () => ({
  createAdminClient: (...args: unknown[]) => createAdminClient(...args),
}));

import { listAdminPlayers, listAdminTeams } from "./platform-directory";

describe("P24 platform directory readers", () => {
  beforeEach(() => {
    requireSuperAdmin.mockReset();
    createAdminClient.mockReset();
    requireSuperAdmin.mockResolvedValue({ userId: "admin-1" });
  });

  it("blocks player listing without super-admin", async () => {
    requireSuperAdmin.mockRejectedValueOnce(new Error("Not allowed."));
    await expect(listAdminPlayers({} as never)).rejects.toThrow("Not allowed.");
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("returns only safe player attributes", async () => {
    const range = vi.fn().mockResolvedValue({
      data: [
        {
          handle: "ace",
          display_name: "Ace",
          country_code: "IN",
          is_discoverable: true,
          created_at: "2026-11-01T00:00:00.000Z",
        },
      ],
      error: null,
      count: 1,
    });
    createAdminClient.mockReturnValue({
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          order: vi.fn(() => ({ range })),
        })),
      })),
    });

    const page = await listAdminPlayers({} as never);
    expect(page.rows).toEqual([
      {
        handle: "ace",
        displayName: "Ace",
        countryCode: "IN",
        isDiscoverable: true,
        createdAt: "2026-11-01T00:00:00.000Z",
      },
    ]);
    expect(JSON.stringify(page)).not.toMatch(/claimed_game_user_id|storage_path|email/i);
  });

  it("lists teams with public operational fields only", async () => {
    const range = vi.fn().mockResolvedValue({
      data: [
        {
          slug: "night-ops",
          name: "Night Ops",
          game_key: "bgmi",
          region_code: "india",
          recruiting: true,
          is_public: true,
          lifecycle_status: "active",
          created_at: "2026-11-02T00:00:00.000Z",
        },
      ],
      error: null,
      count: 1,
    });
    createAdminClient.mockReturnValue({
      from: vi.fn(() => ({
        select: vi.fn(() => ({
          order: vi.fn(() => ({ range })),
        })),
      })),
    });

    const page = await listAdminTeams({} as never);
    expect(page.rows[0]?.slug).toBe("night-ops");
    expect(page.rows[0]?.gameKey).toBe("bgmi");
  });
});
