import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = "https://micronestmicrotoolsesports.vercel.app";
const outDir = path.resolve(__dirname, "../prod");
fs.mkdirSync(outDir, { recursive: true });
const widths = [320, 375, 390, 430, 768, 1024, 1440];

function pngSize(buf) {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), bytes: buf.length };
}

const results = [];
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

for (const w of widths) {
  await page.setViewportSize({ width: w, height: w < 768 ? 812 : 900 });
  await page.goto(`${BASE}/players/kaushal1701`, { waitUntil: "networkidle", timeout: 60_000 });
  await page.waitForTimeout(400);
  const overflow = await page.evaluate(() => {
    const doc = document.documentElement;
    return {
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      overflow: doc.scrollWidth > doc.clientWidth + 1,
    };
  });
  const html = await page.content();
  const checks = {
    heading: await page.getByRole("heading", { level: 1 }).first().isVisible(),
    copy: await page.getByRole("button", { name: /Copy profile link/i }).count(),
    download: await page.getByRole("button", { name: /Download player profile PNG/i }).count(),
    arenaMark: await page.getByText(/Player Identity/i).first().isVisible(),
    privateGameUserId: html.includes("game_user_id"),
    privatePlayerIdLabel: /Private BGMI Player ID|game_user_id/i.test(html),
  };
  const file = path.join(outDir, `public-${w}.png`);
  await page.screenshot({ path: file, fullPage: true });
  results.push({ width: w, overflow, checks, shot: path.basename(file) });
  console.warn(
    JSON.stringify({
      width: w,
      overflow: overflow.overflow,
      copy: checks.copy,
      download: checks.download,
      arena: checks.arenaMark,
    }),
  );
}

await page.setViewportSize({ width: 390, height: 844 });
await page.goto(`${BASE}/players/kaushal1701`, { waitUntil: "networkidle" });
const [download] = await Promise.all([
  page.waitForEvent("download", { timeout: 60_000 }),
  page.getByRole("button", { name: /Download player profile PNG/i }).click(),
]);
const pngName = await download.suggestedFilename();
const pngPath = path.join(outDir, pngName);
await download.saveAs(pngPath);
const size = pngSize(fs.readFileSync(pngPath));
console.warn(JSON.stringify({ png: pngName, ...size }));

await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle" });
const studioGate = (await page.getByText(/Sign in to manage your player identity studio/i).count()) > 0;
console.warn(JSON.stringify({ studioSignedOutGate: studioGate }));
await page.screenshot({ path: path.join(outDir, "studio-signed-out-390.png"), fullPage: true });

fs.writeFileSync(
  path.join(outDir, "smoke-report.json"),
  JSON.stringify({ results, png: { file: pngName, ...size }, studioSignedOutGate: studioGate }, null, 2),
);
await browser.close();
