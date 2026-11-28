import { test, expect } from "@playwright/test";

// FRAGIX homepage: brand-first H1, player/organiser CTAs, illustrative
// demo showcase only (no fabricated listings or org/brand discovery).
test("home page renders the arena hero with player and organiser CTAs", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "FRAGIX" })).toBeVisible();
  await expect(page.getByText("Where Competition Connects").first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Join as a player" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Join as an organiser" }).first()).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Discover tournaments" }).first()
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "DEMO_IGL" })).toBeVisible();
  await expect(page.getByText("DEMO", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Next demo player" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Previous demo player" })).toBeVisible();
  await expect(
    page.getByAltText(/not a real FRAGIX player/i).first()
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "DEMO_ASSAULTER" })).toHaveCount(0);

  await page.getByRole("button", { name: "Next demo player" }).click();
  await expect(page.getByRole("heading", { name: "DEMO_ASSAULTER" })).toBeVisible();
  await expect(page.getByText("Entry Fragger").first()).toBeVisible();
});

test("home page links discovery, tournaments, editorial and tools to real routes", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Browse players/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /View teams/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Browse organisers/i })).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Prize Pool Splitter/i }).first()
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /organizations/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Brands$/i })).toHaveCount(0);
});

test("about page explains the platform and its availability", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "About FRAGIX" })).toBeVisible();
  await expect(page.getByText("Live now").first()).toBeVisible();
  await expect(page.getByText("Public organization discovery").first()).toBeVisible();
});
