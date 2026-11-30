import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
mkdirSync(here, { recursive: true });

const base = process.env.UI01E_BASE_URL ?? "http://localhost:3027";

const shots = [
  {
    name: "ui01e-moderation-queue-desktop-1440.png",
    path: "/workspace/moderation/tournaments",
    width: 1440,
    height: 900,
  },
  {
    name: "ui01e-moderation-queue-mobile-390.png",
    path: "/workspace/moderation/tournaments",
    width: 390,
    height: 844,
  },
  {
    name: "ui01e-review-desktop-1440.png",
    path: "/workspace/moderation/tournaments",
    width: 1440,
    height: 900,
  },
  {
    name: "ui01e-review-mobile-390.png",
    path: "/workspace/moderation/tournaments",
    width: 390,
    height: 844,
  },
  {
    name: "ui01e-history-desktop-1440.png",
    path: "/workspace/moderation/tournaments",
    width: 1440,
    height: 900,
  },
  {
    name: "ui01e-slug-preview-desktop-1440.png",
    path: "/workspace/organizer/tournaments/new",
    width: 1440,
    height: 900,
  },
  {
    name: "ui01e-slug-preview-mobile-390.png",
    path: "/workspace/organizer/tournaments/new",
    width: 390,
    height: 844,
  },
  {
    name: "ui01e-moderation-tablet-768.png",
    path: "/workspace/moderation/tournaments",
    width: 768,
    height: 1024,
  },
  {
    name: "ui01e-moderation-mobile-360.png",
    path: "/workspace/moderation/tournaments",
    width: 360,
    height: 800,
  },
];

const browser = await chromium.launch({ headless: true });
for (const shot of shots) {
  const page = await browser.newPage({
    viewport: { width: shot.width, height: shot.height },
  });
  await page.goto(`${base}${shot.path}`, {
    waitUntil: "domcontentloaded",
    timeout: 60000,
  });
  await page.waitForSelector("h1", { timeout: 30000 });
  await page.waitForTimeout(800);
  await page.screenshot({
    path: join(here, shot.name),
    fullPage: true,
  });
  await page.close();
  console.warn(`saved ${shot.name}`);
}
await browser.close();
