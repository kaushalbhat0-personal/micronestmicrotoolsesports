import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(__dirname, "logo-repair-home-desktop-1440.png");
const base = process.env.FRAGIX_BASE_URL ?? "http://127.0.0.1:3031";

await mkdir(__dirname, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${base}/`, { waitUntil: "domcontentloaded" });
await page.waitForSelector('img[src*="fragix-logo"]');
const logos = await page.locator('img[src*="fragix-logo"]').evaluateAll((els) =>
  els.map((e) => ({
    src: e.getAttribute("src"),
    naturalWidth: e.naturalWidth,
    width: e.width,
    complete: e.complete,
  })),
);
console.log(JSON.stringify(logos, null, 2));
await page.screenshot({ path: out, fullPage: false });
console.log(`wrote ${out}`);
await browser.close();
