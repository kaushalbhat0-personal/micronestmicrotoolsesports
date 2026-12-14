import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requirePasswordRecoverySession,
  updateUser,
  signOut,
  cookieDelete,
  redirect,
} = vi.hoisted(() => ({
  requirePasswordRecoverySession: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
  cookieDelete: vi.fn(),
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));

vi.mock("@/lib/auth/recovery-session", () => ({
  requirePasswordRecoverySession,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { updateUser, signOut },
  }),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    delete: cookieDelete,
  }),
}));

vi.mock("next/navigation", () => ({
  redirect,
}));

import { updateRecoveredPasswordAction } from "./actions";

function form(password: string, confirm: string): FormData {
  const data = new FormData();
  data.set("password", password);
  data.set("confirm_password", confirm);
  return data;
}

describe("updateRecoveredPasswordAction (P29.1)", () => {
  beforeEach(() => {
    requirePasswordRecoverySession.mockReset();
    updateUser.mockReset();
    signOut.mockReset();
    cookieDelete.mockReset();
    redirect.mockClear();
  });

  it("rejects a mismatch without calling Auth", async () => {
    const result = await updateRecoveredPasswordAction(
      { ok: false, message: "" },
      form("longenough1", "different1"),
    );
    expect(result.ok).toBe(false);
    expect(result.message).toContain("do not match");
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("rejects a weak password without calling Auth", async () => {
    const result = await updateRecoveredPasswordAction(
      { ok: false, message: "" },
      form("short", "short"),
    );
    expect(result.ok).toBe(false);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("refuses updates when the recovery session is missing", async () => {
    requirePasswordRecoverySession.mockResolvedValue({
      ok: false,
      message: "This reset link is invalid or has expired. Request a new password reset.",
    });

    const result = await updateRecoveredPasswordAction(
      { ok: false, message: "" },
      form("longenough1", "longenough1"),
    );
    expect(result.ok).toBe(false);
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("updates the password, closes the recovery session, and redirects to success", async () => {
    requirePasswordRecoverySession.mockResolvedValue({
      ok: true,
      userId: "11111111-1111-4111-8111-111111111111",
    });
    updateUser.mockResolvedValue({ error: null });
    signOut.mockResolvedValue({ error: null });

    await expect(
      updateRecoveredPasswordAction(
        { ok: false, message: "" },
        form("longenough1", "longenough1"),
      ),
    ).rejects.toThrow("REDIRECT:/reset-password?updated=1");

    expect(updateUser).toHaveBeenCalledWith({ password: "longenough1" });
    expect(cookieDelete).toHaveBeenCalledWith("fragix_pw_recovery");
    expect(signOut).toHaveBeenCalled();
  });
});
