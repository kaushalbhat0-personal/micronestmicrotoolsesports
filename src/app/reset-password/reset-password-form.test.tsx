import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ResetPasswordForm } from "./reset-password-form";
import ResetPasswordPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: () => undefined, refresh: () => undefined }),
}));

vi.mock("@/lib/auth/recovery-session", () => ({
  resolvePasswordRecoveryState: async () => ({ kind: "invalid" }),
}));

describe("reset-password UI (P29.1)", () => {
  it("exposes labelled password fields, confirmation, and visibility controls", () => {
    const html = renderToStaticMarkup(<ResetPasswordForm />);
    expect(html).toContain('aria-label="Set new password"');
    expect(html).toContain('for="reset-password"');
    expect(html).toContain('for="reset-confirm"');
    expect(html).toContain("Show password");
    expect(html).toContain("At least 8 characters");
    expect(html).toContain("Update password");
  });

  it("shows an invalid-link state when no recovery session is active", async () => {
    const page = await ResetPasswordPage({
      searchParams: Promise.resolve({ error: "link-expired" }),
    });
    const html = renderToStaticMarkup(page);
    expect(html).toContain("Reset link unavailable");
    expect(html).toContain("invalid, expired, or already used");
    expect(html).toContain("/forgot-password");
    expect(html).not.toContain("Set new password");
  });
});
