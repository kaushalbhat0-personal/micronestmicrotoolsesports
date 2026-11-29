/**
 * P27.1 anonymous production smoke (no credentials).
 * Verifies sign-in gate + public organiser/tournament surfaces.
 * Does NOT claim authenticated creation.
 */
import { chromium, devices } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.PLAYWRIGHT_BASE_URL ?? "https://micronestmicrotoolsesports.vercel.app";
const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "anon-screens");
mkdirSync(outDir, { recursive: true });

const viewports = [
  { name: "1440", width: 1440, height: 900 },
  { name: "1024", width: 1024, height: 768 },
  { name: "768", width: 768, height: 1024 },
  { name: "390", width: 390, height: 844 },
  { name: "375", width: 375, height: 812 },
  { name: "320", width: 320, height: 568 },
];

const results = [];

async function checkOverflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      overflow: doc.scrollWidth > doc.clientWidth + 1,
    };
  });
}

const browser = await chromium.launch({ headless: true });
try {
  // Desktop anon onboarding gate
  {
    const context = await browser.newContext({ ...devices["Desktop Chrome"] });
    const page = await context.newPage();
    await page.goto(`${BASE}/onboarding/organiser`, { waitUntil: "networkidle" });
    const signIn = page.getByRole("link", { name: /sign in/i });
    await signIn.waitFor({ state: "visible", timeout: 20000 });
    const hasForm = await page.locator('form[aria-label="Create an organiser"]').count();
    await page.screenshot({
      path: join(outDir, "onboarding-organiser-anon-desktop.png"),
      fullPage: true,
    });
    results.push({
      route: "/onboarding/organiser",
      auth: "anonymous",
      signInVisible: true,
      createFormPresent: hasForm > 0,
      note: "Expected: sign-in CTA; create form only when authenticated (and when app deploy includes P27.1 UI)",
    });
    await context.close();
  }

  // Public organisers + tournaments
  for (const route of ["/organizers", "/tournaments", "/workspace/organizer"]) {
    const context = await browser.newContext({ ...devices["Desktop Chrome"] });
    const page = await context.newPage();
    const res = await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
    const status = res?.status() ?? 0;
    const overflow = await checkOverflow(page);
    await page.screenshot({
      path: join(outDir, `${route.replaceAll("/", "_") || "root"}-desktop.png`),
      fullPage: true,
    });
    results.push({ route, status, overflow, auth: "anonymous" });
    await context.close();
  }

  // Responsive onboarding gate
  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
    });
    const page = await context.newPage();
    await page.goto(`${BASE}/onboarding/organiser`, { waitUntil: "networkidle" });
    const overflow = await checkOverflow(page);
    await page.screenshot({
      path: join(outDir, `onboarding-organiser-${vp.name}.png`),
      fullPage: true,
    });
    results.push({
      route: "/onboarding/organiser",
      viewport: vp.name,
      overflow: overflow.overflow,
      scrollWidth: overflow.scrollWidth,
      clientWidth: overflow.clientWidth,
    });
    await context.close();
  }
} finally {
  await browser.close();
}

console.log(JSON.stringify({ base: BASE, results }, null, 2));
