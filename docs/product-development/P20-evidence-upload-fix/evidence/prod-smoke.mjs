import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = "https://micronestmicrotoolsesports.vercel.app";
const outDir = __dirname;
fs.mkdirSync(outDir, { recursive: true });

function pngSize(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const report = {};

await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle", timeout: 60_000 });
report.settings = {
  status: page.url(),
  studioGate: (await page.getByText(/Sign in to manage your player identity studio/i).count()) > 0,
  ownershipSection: (await page.locator("#bgmi-ownership-verification").count()) > 0,
  chooseControl: (await page.getByRole("button", { name: /Choose (required|optional).*screenshot/i }).count()) > 0,
};
await page.screenshot({ path: path.join(outDir, "settings-signed-out.png"), fullPage: true });

await page.goto(`${BASE}/players/kaushal1701`, { waitUntil: "networkidle", timeout: 60_000 });
const html = await page.content();
report.public = {
  heading: await page.getByRole("heading", { level: 1 }).first().isVisible(),
  arena: (await page.getByText(/Player Identity/i).first().isVisible()) === true,
  copy: (await page.getByRole("button", { name: /Copy profile link/i }).count()) > 0,
  download: (await page.getByRole("button", { name: /Download player profile PNG/i }).count()) > 0,
  privateGameUserId: html.includes("game_user_id"),
  privateEvidencePath: /private-verification|bgmi-ownership\//i.test(html),
  overflow: await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1),
};
await page.screenshot({ path: path.join(outDir, "public-390.png"), fullPage: true });

const [download] = await Promise.all([
  page.waitForEvent("download", { timeout: 60_000 }),
  page.getByRole("button", { name: /Download player profile PNG/i }).click(),
]);
const pngName = await download.suggestedFilename();
const pngPath = path.join(outDir, pngName);
await download.saveAs(pngPath);
report.png = { file: pngName, ...pngSize(fs.readFileSync(pngPath)) };

fs.writeFileSync(path.join(outDir, "smoke-report.json"), JSON.stringify(report, null, 2));
console.warn(JSON.stringify(report));
await browser.close();
