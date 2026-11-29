import { test, expect } from "@playwright/test";

// FRAGIX homepage: brand-first hero, player/organiser CTAs, fictional
// showcase only (no fabricated listings or org/brand discovery).
test("home page renders the arena hero with player and organiser CTAs", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("FRAGIX").first()).toBeVisible();
  await expect(page.getByText("Where Competition Connects").first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Your game\. Your identity\. Your arena\./i }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Join as a player" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Host a tournament" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore tournaments" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "ARJUN" })).toBeVisible();
  await expect(page.getByText("FICTIONAL", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Fictional showcase profile").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Next fictional showcase profile" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Previous fictional showcase profile" }),
  ).toBeVisible();
  await expect(page.getByAltText(/not a real FRAGIX player/i).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "RAZOR" })).toHaveCount(0);

  await page.getByRole("button", { name: "Next fictional showcase profile" }).click();
  await expect(page.getByRole("heading", { name: "RAZOR" })).toBeVisible();
  await expect(page.getByText("Entry Fragger").first()).toBeVisible();
});

test("home page links competition pathways and tools to real routes", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: /Browse players/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Discover teams/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Browse organisers/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Prize Pool Splitter/i }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /organizations/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Brands$/i })).toHaveCount(0);
});

test("about page explains the platform and its availability", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { name: "About FRAGIX" })).toBeVisible();
  await expect(page.getByText("Live now").first()).toBeVisible();
  await expect(page.getByText("Public organization discovery").first()).toBeVisible();
});
