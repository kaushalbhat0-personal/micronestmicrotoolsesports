import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = "https://micronestmicrotoolsesports.vercel.app";
const routes = [
  "/",
  "/players",
  "/players/kaushal1701",
  "/teams",
  "/tournaments",
  "/news",
  "/tools",
  "/tools/prize-pool-splitter",
  "/login",
  "/signup",
  "/settings/profile",
  "/about",
];

function pngSize(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const results = [];

for (const route of routes) {
  const res = await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForTimeout(200);
  const html = await page.content();
  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      overflow: doc.scrollWidth > doc.clientWidth + 1,
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
    };
  });
  results.push({
    route,
    status: res?.status() ?? null,
    privateLeak:
      html.includes("game_user_id") ||
      /BGMI Player ID/i.test(html) ||
      /ownership-evidence/i.test(html),
    ...metrics,
  });
}

await page.goto(`${BASE}/players/kaushal1701`, { waitUntil: "networkidle", timeout: 60_000 });
const [download] = await Promise.all([
  page.waitForEvent("download", { timeout: 60_000 }),
  page.getByRole("button", { name: /Download player profile PNG/i }).click(),
]);
const pngPath = path.join(__dirname, "prod-player.png");
await download.saveAs(pngPath);
const png = { file: "prod-player.png", ...pngSize(fs.readFileSync(pngPath)) };

console.warn(JSON.stringify({ results, png }, null, 2));
await browser.close();
