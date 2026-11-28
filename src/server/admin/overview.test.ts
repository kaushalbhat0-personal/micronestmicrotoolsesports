import { beforeEach, describe, expect, it, vi } from "vitest";

const requireSuperAdmin = vi.fn();
const createAdminClient = vi.fn();

vi.mock("@/lib/auth/require-super-admin", () => ({
  requireSuperAdmin: (...args: unknown[]) => requireSuperAdmin(...args),
}));

vi.mock("@/server/supabase-admin", () => ({
  createAdminClient: (...args: unknown[]) => createAdminClient(...args),
}));

import { getAdminOverviewMetrics } from "./overview";

type CountReply = { count: number | null; error: { message: string } | null };

function makeAdminClient(handlers: {
  headCount: (table: string, eq?: { col: string; val: string }) => CountReply;
  profiles: Array<{
    user_id: string;
    handle: string;
    display_name: string;
    avatar_path: string | null;
    bio: string | null;
  }>;
  gameProfiles: Array<{ player_user_id: string }>;
}) {
  return {
    from(table: string) {
      return {
        select(_cols: string, opts?: { count?: string; head?: boolean }) {
          if (opts?.head) {
            const thenable = {
              eq(col: string, val: string) {
                return Promise.resolve(handlers.headCount(table, { col, val }));
              },
              then(
                resolve: (value: CountReply) => void,
                reject?: (reason: unknown) => void,
              ) {
                return Promise.resolve(handlers.headCount(table)).then(resolve, reject);
              },
            };
            return thenable;
          }
          return {
            limit() {
              if (table === "player_profiles") {
                return Promise.resolve({ data: handlers.profiles, error: null });
              }
              return Promise.resolve({ data: [], error: null });
            },
            then(
              resolve: (value: { data: unknown; error: null }) => void,
              reject?: (reason: unknown) => void,
            ) {
              if (table === "player_game_profiles") {
                return Promise.resolve({
                  data: handlers.gameProfiles,
                  error: null,
                }).then(resolve, reject);
              }
              return Promise.resolve({ data: [], error: null }).then(resolve, reject);
            },
          };
        },
      };
    },
  };
}

describe("P24 admin overview metrics", () => {
  beforeEach(() => {
    requireSuperAdmin.mockReset();
    createAdminClient.mockReset();
    requireSuperAdmin.mockResolvedValue({ userId: "admin-1" });
  });

  it("requires super-admin before creating the elevated client", async () => {
    requireSuperAdmin.mockRejectedValueOnce(new Error("forbidden"));
    await expect(getAdminOverviewMetrics({} as never)).rejects.toThrow("forbidden");
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("derives accurate counts and isolates unavailable metrics", async () => {
    createAdminClient.mockReturnValue(
      makeAdminClient({
        headCount: (table, eq) => {
          if (table === "teams") {
            return { count: null, error: { message: "boom" } };
          }
          if (table === "player_profiles" && !eq) {
            return { count: 3, error: null };
          }
          if (table === "player_profiles" && eq?.val === true as unknown as string) {
            return { count: 1, error: null };
          }
          if (table === "player_bgmi_ownership_cases" && eq?.val === "pending_review") {
            return { count: 2, error: null };
          }
          if (table === "player_bgmi_ownership_cases" && eq?.val === "approved") {
            return { count: 4, error: null };
          }
          if (table === "player_bgmi_ownership_cases" && eq?.val === "rejected") {
            return { count: 0, error: null };
          }
          if (table === "player_bgmi_ownership_cases" && eq?.val === "id_mismatch") {
            return { count: 1, error: null };
          }
          if (table === "player_profiles" && eq?.col === "is_discoverable") {
            return { count: 1, error: null };
          }
          return { count: 5, error: null };
        },
        profiles: [
          {
            user_id: "p1",
            handle: "ace",
            display_name: "Ace",
            avatar_path: "x/avatar.png",
            bio: null,
          },
          {
            user_id: "p2",
            handle: "nova",
            display_name: "Nova",
            avatar_path: null,
            bio: null,
          },
        ],
        gameProfiles: [{ player_user_id: "p1" }],
      }),
    );

    const metrics = await getAdminOverviewMetrics({} as never);
    expect(requireSuperAdmin).toHaveBeenCalledTimes(1);
    expect(metrics.totalPlayers).toEqual({ count: 3 });
    expect(metrics.completeProfiles).toEqual({ count: 1 });
    expect(metrics.discoverablePlayers).toEqual({ count: 1 });
    expect(metrics.pendingOwnership).toEqual({ count: 2 });
    expect(metrics.approvedOwnership).toEqual({ count: 4 });
    expect(metrics.rejectedOwnership).toEqual({ count: 0 });
    expect(metrics.invalidatedOwnership).toEqual({ count: 1 });
    expect(metrics.totalTeams).toEqual({ count: null, error: "Unavailable" });
    expect(metrics.totalTournaments).toEqual({ count: 5 });
    expect(metrics.totalOrganisers).toEqual({ count: 5 });
  });
});
