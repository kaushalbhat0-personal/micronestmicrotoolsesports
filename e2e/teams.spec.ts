import { test, expect } from "@playwright/test";

test("teams directory renders Arena shell and create CTA", async ({ page }) => {
  await page.goto("/teams");
  await expect(
    page.getByRole("heading", { name: "Discover competitive teams." }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Create a team" }).first()).toBeVisible();
});

test("mobile team filter disclosure opens and closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/teams");
  const toggle = page.getByRole("button", { name: /Show filters|Hide filters/ });
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.getByRole("button", { name: "Hide filters" })).toBeVisible();
  await expect(page.getByLabel("Search teams")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Show filters/ })).toBeVisible();
});

test("tournament directory shares the same mobile filter disclosure pattern", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/tournaments");
  const toggle = page.getByRole("button", { name: /Show filters|Hide filters/ });
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.getByRole("button", { name: "Hide filters" })).toBeVisible();
});
