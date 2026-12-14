import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.fn();
const getClaims = vi.fn();
const cookieGet = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getUser, getClaims },
  }),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: cookieGet,
  }),
}));

import { resolvePasswordRecoveryState } from "./recovery-session";

const USER_ID = "11111111-1111-4111-8111-111111111111";

describe("resolvePasswordRecoveryState (P29.1)", () => {
  beforeEach(() => {
    getUser.mockReset();
    getClaims.mockReset();
    cookieGet.mockReset();
  });

  it("allows a gated recovery session", async () => {
    cookieGet.mockReturnValue({ value: USER_ID });
    getUser.mockResolvedValue({ data: { user: { id: USER_ID } } });
    getClaims.mockResolvedValue({
      data: { claims: { amr: [{ method: "otp" }] } },
    });

    await expect(resolvePasswordRecoveryState()).resolves.toEqual({
      kind: "ready",
      userId: USER_ID,
    });
  });

  it("does not let an ordinary password session enter recovery", async () => {
    cookieGet.mockReturnValue({ value: USER_ID });
    getUser.mockResolvedValue({ data: { user: { id: USER_ID } } });
    getClaims.mockResolvedValue({
      data: { claims: { amr: ["password"] } },
    });

    await expect(resolvePasswordRecoveryState()).resolves.toEqual({
      kind: "signed-in",
    });
  });

  it("rejects a signed-in user without a recovery gate", async () => {
    cookieGet.mockReturnValue(undefined);
    getUser.mockResolvedValue({ data: { user: { id: USER_ID } } });

    await expect(resolvePasswordRecoveryState()).resolves.toEqual({
      kind: "signed-in",
    });
    expect(getClaims).not.toHaveBeenCalled();
  });

  it("rejects a missing or mismatched recovery session", async () => {
    cookieGet.mockReturnValue({ value: USER_ID });
    getUser.mockResolvedValue({ data: { user: null } });

    await expect(resolvePasswordRecoveryState()).resolves.toEqual({
      kind: "invalid",
    });
  });
});
