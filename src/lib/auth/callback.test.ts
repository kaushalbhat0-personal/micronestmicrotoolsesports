import { beforeEach, describe, expect, it, vi } from "vitest";

const exchangeCodeForSession = vi.fn();
const verifyOtp = vi.fn();
const getUser = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: {
      exchangeCodeForSession,
      verifyOtp,
      getUser,
    },
  }),
}));

import { completeAuthCallback } from "./callback";

const USER_ID = "11111111-1111-4111-8111-111111111111";

function request(path: string): Request {
  return new Request(`https://fragix.example${path}`);
}

describe("completeAuthCallback — recovery and safe redirects (P29.1)", () => {
  beforeEach(() => {
    exchangeCodeForSession.mockReset();
    verifyOtp.mockReset();
    getUser.mockReset();
  });

  it("exchanges a recovery code, sets the gate cookie, and strips the code", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: USER_ID } } });

    const response = await completeAuthCallback(
      request("/auth/callback?code=secret-code&next=/reset-password"),
    );

    expect(exchangeCodeForSession).toHaveBeenCalledWith("secret-code");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://fragix.example/reset-password",
    );
    expect(response.headers.get("location")).not.toContain("secret-code");
    const cookie = response.cookies.get("fragix_pw_recovery");
    expect(cookie?.value).toBe(USER_ID);
    expect(cookie?.httpOnly).toBe(true);
  });

  it("verifies a recovery token hash without exposing it on the redirect", async () => {
    verifyOtp.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: USER_ID } } });

    const response = await completeAuthCallback(
      request(
        "/auth/callback?token_hash=secret-hash&type=recovery&next=/reset-password",
      ),
    );

    expect(verifyOtp).toHaveBeenCalledWith({
      type: "recovery",
      token_hash: "secret-hash",
    });
    expect(response.headers.get("location")).toBe(
      "https://fragix.example/reset-password",
    );
    expect(response.headers.get("location")).not.toContain("secret-hash");
  });

  it("fails closed to the reset page for invalid or reused recovery codes", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: { message: "invalid" } });

    const response = await completeAuthCallback(
      request("/auth/callback?code=used-code&next=/reset-password"),
    );

    expect(response.headers.get("location")).toBe(
      "https://fragix.example/reset-password?error=link-expired",
    );
    expect(response.cookies.get("fragix_pw_recovery")).toBeUndefined();
  });

  it("keeps non-recovery invalid links on the existing login error path", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: { message: "invalid" } });

    const response = await completeAuthCallback(
      request("/auth/callback?code=bad&next=/settings/profile"),
    );

    const location = response.headers.get("location") ?? "";
    expect(location.startsWith("https://fragix.example/login?")).toBe(true);
    expect(location).toContain("error=link-expired");
    expect(location).toContain("next=%2Fsettings%2Fprofile");
  });

  it("rejects open redirects after a successful exchange", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: null });
    getUser.mockResolvedValue({ data: { user: { id: USER_ID } } });

    const response = await completeAuthCallback(
      request("/auth/callback?code=ok&next=https://evil.example/phish"),
    );

    expect(response.headers.get("location")).toBe("https://fragix.example/workspace");
    expect(response.cookies.get("fragix_pw_recovery")).toBeUndefined();
  });

  it("does not treat a recovery landing without a code as a completed reset", async () => {
    const response = await completeAuthCallback(
      request("/auth/callback?next=/reset-password"),
    );

    expect(exchangeCodeForSession).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(
      "https://fragix.example/reset-password",
    );
    expect(response.cookies.get("fragix_pw_recovery")).toBeUndefined();
  });
});
