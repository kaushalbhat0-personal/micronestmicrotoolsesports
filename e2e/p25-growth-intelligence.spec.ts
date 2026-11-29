import { expect, test } from "@playwright/test";

test.describe("P25 Growth & Operations Intelligence — anonymous gates", () => {
  test("anonymous visitor cannot operate growth workspace", async ({ page }) => {
    const response = await page.goto("/workspace/admin/growth", {
      waitUntil: "domcontentloaded",
    });
    expect(response?.ok() ?? false).toBe(true);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/sign in|not allowed/i).first()).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Control Center" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Growth" })).toBeVisible();
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/claimed_game_user_id|storage_path|SERVICE_ROLE|game_user_id/i);
    // Must not expose operational metric inventories to anonymous users.
    await expect(page.getByRole("heading", { name: /activation funnel/i })).toHaveCount(0);
  });

  test("invalid window query still renders gated shell without crash", async ({ page }) => {
    const response = await page.goto("/workspace/admin/growth?window=not-a-window", {
      waitUntil: "domcontentloaded",
    });
    expect(response?.ok() ?? false).toBe(true);
    await expect(page.getByText(/sign in|not allowed/i).first()).toBeVisible();
  });
});
