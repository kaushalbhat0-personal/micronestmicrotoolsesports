import { expect, test } from "@playwright/test";

const ADMIN_ROUTES = [
  "/workspace/admin",
  "/workspace/admin/growth",
  "/workspace/admin/activity",
  "/workspace/admin/players",
  "/workspace/admin/teams",
  "/workspace/admin/organisers",
  "/workspace/admin/tournaments",
  "/workspace/admin/settings",
] as const;

test.describe("P24 Super Admin Control Center — anonymous gates", () => {
  for (const route of ADMIN_ROUTES) {
    test(`anonymous visitor cannot operate ${route}`, async ({ page }) => {
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(response?.ok() ?? false).toBe(true);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // Must show sign-in or not-allowed — never approve/reject or metric inventories for anon.
      const denied = page.getByText(/sign in|not allowed/i);
      await expect(denied.first()).toBeVisible();
      await expect(page.getByRole("button", { name: /approve|reject/i })).toHaveCount(0);
      const body = await page.locator("body").innerText();
      expect(body).not.toMatch(/claimed_game_user_id|storage_path|SERVICE_ROLE/i);
    });
  }

  test("ownership review remains gated for anonymous users", async ({ page }) => {
    await page.goto("/workspace/moderation/bgmi-ownership", { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/sign in|not allowed/i).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /approve/i })).toHaveCount(0);
  });
});
