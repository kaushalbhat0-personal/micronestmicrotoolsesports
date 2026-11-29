import { beforeEach, describe, expect, it, vi } from "vitest";

const requireSuperAdmin = vi.fn();
const createAdminClient = vi.fn();

vi.mock("@/lib/auth/require-super-admin", () => ({
  requireSuperAdmin: (...args: unknown[]) => requireSuperAdmin(...args),
}));

vi.mock("@/server/supabase-admin", () => ({
  createAdminClient: (...args: unknown[]) => createAdminClient(...args),
}));

import { getGrowthIntelligence } from "./growth-intelligence";

type CountReply = { count: number | null; error: { message: string } | null };

function headChain(reply: CountReply | ((eq?: { col: string; val: unknown }) => CountReply)) {
  const resolveReply = (eq?: { col: string; val: unknown }) =>
    typeof reply === "function" ? reply(eq) : reply;

  const thenable = {
    eq(col: string, val: unknown) {
      return {
        gte() {
          return Promise.resolve(resolveReply({ col, val }));
        },
        not() {
          return Promise.resolve(resolveReply({ col, val }));
        },
        then(onFulfilled: (v: CountReply) => unknown, onRejected?: (e: unknown) => unknown) {
          return Promise.resolve(resolveReply({ col, val })).then(onFulfilled, onRejected);
        },
      };
    },
    gte() {
      return Promise.resolve(resolveReply());
    },
    not() {
      return Promise.resolve(resolveReply());
    },
    in() {
      return {
        not() {
          return {
            not() {
              return {
                limit() {
                  return Promise.resolve({ data: [], error: null });
                },
              };
            },
          };
        },
      };
    },
    order() {
      return {
        limit() {
          return Promise.resolve({ data: [], error: null });
        },
      };
    },
    limit() {
      return Promise.resolve({ data: [], error: null });
    },
    then(onFulfilled: (v: CountReply) => unknown, onRejected?: (e: unknown) => unknown) {
      return Promise.resolve(resolveReply()).then(onFulfilled, onRejected);
    },
  };
  return thenable;
}

describe("P25 getGrowthIntelligence", () => {
  beforeEach(() => {
    requireSuperAdmin.mockReset();
    createAdminClient.mockReset();
    requireSuperAdmin.mockResolvedValue({ userId: "admin-1" });
  });

  it("requires super-admin before elevated reads", async () => {
    requireSuperAdmin.mockRejectedValueOnce(new Error("Not allowed."));
    await expect(getGrowthIntelligence({} as never)).rejects.toThrow("Not allowed.");
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("returns funnel stages, consent≠eligibility, and never leaks private BGMI IDs", async () => {
    createAdminClient.mockReturnValue({
      from(table: string) {
        return {
          select(_cols: string, opts?: { count?: string; head?: boolean }) {
            if (opts?.head) {
              if (table === "player_profiles") {
                return headChain({ count: 10, error: null });
              }
              if (table === "app_users") {
                return headChain({ count: 12, error: null });
              }
              if (table === "player_bgmi_ownership_cases") {
                return headChain((eq) => {
                  if (eq?.val === "approved") return { count: 3, error: null };
                  if (eq?.val === "pending_review") return { count: 2, error: null };
                  if (eq?.val === "rejected") return { count: 1, error: null };
                  if (eq?.val === "withdrawn") return { count: 0, error: null };
                  if (eq?.val === "id_mismatch") return { count: 1, error: null };
                  return { count: 4, error: null }; // submitted_at not null
                });
              }
              if (table === "teams") {
                return headChain({ count: 5, error: null });
              }
              if (table === "tournaments") {
                return headChain({ count: 6, error: null });
              }
              if (table === "organizers") {
                return headChain({ count: 2, error: null });
              }
              return headChain({ count: 0, error: null });
            }

            // Non-head selects used by scans
            if (table === "player_profiles") {
              return {
                limit() {
                  return Promise.resolve({
                    data: [
                      {
                        user_id: "p1",
                        handle: "ace",
                        display_name: "Ace",
                        avatar_path: "x/avatar.png",
                        bio: null,
                        is_discoverable: true,
                        created_at: "2026-11-01T00:00:00.000Z",
                      },
                      {
                        user_id: "p2",
                        handle: "nova",
                        display_name: "Nova",
                        avatar_path: null,
                        bio: null,
                        is_discoverable: true,
                        created_at: "2026-11-02T00:00:00.000Z",
                      },
                      {
                        user_id: "p3",
                        handle: "quiet",
                        display_name: "Quiet",
                        avatar_path: "y/avatar.png",
                        bio: "bio",
                        is_discoverable: false,
                        created_at: "2026-11-03T00:00:00.000Z",
                      },
                    ],
                    error: null,
                  });
                },
              };
            }
            if (table === "player_game_profiles") {
              return {
                eq() {
                  return {
                    limit() {
                      return Promise.resolve({
                        data: [
                          { player_user_id: "p1", game_user_id: "11111111" },
                          { player_user_id: "p2", game_user_id: null },
                        ],
                        error: null,
                      });
                    },
                  };
                },
                then(
                  onFulfilled: (v: { data: unknown; error: null }) => unknown,
                  onRejected?: (e: unknown) => unknown,
                ) {
                  return Promise.resolve({
                    data: [
                      { player_user_id: "p1" },
                      { player_user_id: "p3" },
                    ],
                    error: null,
                  }).then(onFulfilled, onRejected);
                },
                limit() {
                  return Promise.resolve({
                    data: [{ player_user_id: "p1" }, { player_user_id: "p3" }],
                    error: null,
                  });
                },
              };
            }
            if (table === "player_bgmi_ownership_cases") {
              return {
                eq() {
                  return {
                    limit() {
                      return Promise.resolve({
                        data: [{ player_id: "p1", claimed_game_user_id: "11111111" }],
                        error: null,
                      });
                    },
                    order() {
                      return {
                        limit() {
                          return Promise.resolve({
                            data: [{ submitted_at: "2026-11-20T00:00:00.000Z" }],
                            error: null,
                          });
                        },
                      };
                    },
                  };
                },
                in() {
                  return {
                    not() {
                      return {
                        not() {
                          return {
                            limit() {
                              return Promise.resolve({
                                data: [
                                  {
                                    submitted_at: "2026-11-01T00:00:00.000Z",
                                    decided_at: "2026-11-01T10:00:00.000Z",
                                  },
                                ],
                                error: null,
                              });
                            },
                          };
                        },
                      };
                    },
                  };
                },
              };
            }
            if (table === "team_members") {
              return {
                eq() {
                  return {
                    limit() {
                      return Promise.resolve({
                        data: [{ team_id: "t1" }, { team_id: "t1" }, { team_id: "t2" }],
                        error: null,
                      });
                    },
                  };
                },
              };
            }
            if (table === "tournaments") {
              return {
                select() {
                  return this;
                },
                not() {
                  return {
                    limit() {
                      return Promise.resolve({
                        data: [{ organizer_id: "o1" }, { organizer_id: "o1" }],
                        error: null,
                      });
                    },
                  };
                },
                limit() {
                  return Promise.resolve({
                    data: [
                      {
                        lifecycle: "published",
                        starts_at: "2099-01-01T00:00:00.000Z",
                      },
                      {
                        lifecycle: "draft",
                        starts_at: "2026-01-01T00:00:00.000Z",
                      },
                    ],
                    error: null,
                  });
                },
              };
            }
            return {
              limit() {
                return Promise.resolve({ data: [], error: null });
              },
            };
          },
        };
      },
    });

    const report = await getGrowthIntelligence({} as never, "30");
    expect(report.window).toBe("30");
    expect(report.overview.totalPlayerProfiles.count).toBe(10);
    expect(report.overview.completeProfiles.count).toBe(2); // p1 + p3
    expect(report.overview.discoveryOptIn.count).toBe(2); // p1 + p2
    expect(report.discovery.optedInNotEligible.count).toBe(1); // p2 opted in incomplete
    expect(report.overview.registryEligibleDiscoverable.count).toBe(1); // p1
    expect(report.funnel.map((s) => s.id)).toEqual([
      "registered",
      "profile_created",
      "profile_complete",
      "bgmi_id",
      "ownership_submitted",
      "ownership_approved",
      "registry_eligible",
    ]);
    expect(report.funnel[0]?.conversionFromPrevious).toBeNull();
    expect(report.unavailable.some((u) => u.metric.includes("Active users"))).toBe(true);

    const serialized = JSON.stringify(report);
    expect(serialized).not.toContain("11111111");
    expect(serialized).not.toContain("claimed_game_user_id");
    expect(serialized).not.toContain("storage_path");
    expect(serialized).not.toContain("internal_reason");
    expect(serialized).not.toMatch(/"game_user_id"\s*:/);
  });
});
