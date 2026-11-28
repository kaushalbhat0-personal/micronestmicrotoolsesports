/**
 * P19 viewport capture + overflow probe (public profile + studio shell).
 * Usage: node capture-viewports.mjs [baseUrl]
 * Default base: http://127.0.0.1:3000
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const evidenceRoot = path.resolve(__dirname, "..");
const base = process.argv[2] ?? "http://127.0.0.1:3000";

const viewports = [
  { name: "1440x900", w: 1440, h: 900, band: "desktop" },
  { name: "1024x768", w: 1024, h: 768, band: "desktop" },
  { name: "768x1024", w: 768, h: 1024, band: "tablet" },
  { name: "430x932", w: 430, h: 932, band: "mobile" },
  { name: "390x844", w: 390, h: 844, band: "mobile" },
  { name: "375x812", w: 375, h: 812, band: "mobile" },
  { name: "320x720", w: 320, h: 720, band: "mobile" },
];

const routes = [
  { key: "public", path: "/players/kaushal1701" },
  { key: "studio", path: "/settings/profile" },
];

function bandDir(band) {
  return path.join(evidenceRoot, band);
}

async function overflowReport(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const scrollWidth = Math.max(doc.scrollWidth, body.scrollWidth);
    const clientWidth = doc.clientWidth;
    const offenders = [];
    for (const el of document.querySelectorAll("body *")) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.scrollWidth > clientWidth + 1) {
        const rect = el.getBoundingClientRect();
        if (rect.width > clientWidth + 1) {
          offenders.push({
            tag: el.tagName.toLowerCase(),
            cls: (el.className || "").toString().slice(0, 80),
            sw: el.scrollWidth,
            cw: clientWidth,
          });
        }
      }
      if (offenders.length >= 8) break;
    }
    return {
      scrollWidth,
      clientWidth,
      overflow: scrollWidth > clientWidth + 1,
      offenders,
    };
  });
}

const results = [];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();

for (const route of routes) {
  for (const vp of viewports) {
    const page = await context.newPage();
    await page.setViewportSize({ width: vp.w, height: vp.h });
    const url = `${base}${route.path}`;
    let status = "ok";
    try {
      const response = await page.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
      if (response && response.status() >= 400) {
        status = `http-${response.status()}`;
      }
      await page.waitForTimeout(400);
      const overflow = await overflowReport(page);
      const outDir = bandDir(vp.band);
      fs.mkdirSync(outDir, { recursive: true });
      const file = path.join(outDir, `${route.key}-${vp.name}.png`);
      await page.screenshot({ path: file, fullPage: true });
      results.push({
        route: route.key,
        viewport: vp.name,
        band: vp.band,
        file: path.relative(evidenceRoot, file),
        status,
        overflow: overflow.overflow,
        scrollWidth: overflow.scrollWidth,
        clientWidth: overflow.clientWidth,
        offenders: overflow.offenders,
      });
      console.log(
        JSON.stringify({
          route: route.key,
          viewport: vp.name,
          overflow: overflow.overflow,
          file: path.basename(file),
          status,
        }),
      );
    } catch (err) {
      results.push({
        route: route.key,
        viewport: vp.name,
        band: vp.band,
        status: "error",
        error: err instanceof Error ? err.message : String(err),
      });
      console.error(route.key, vp.name, err);
    } finally {
      await page.close();
    }
  }
}

await browser.close();

const reportPath = path.join(evidenceRoot, "overflow-report.json");
fs.writeFileSync(reportPath, JSON.stringify(results, null, 2));
console.log("WROTE", reportPath);
const bad = results.filter((r) => r.overflow || r.status !== "ok");
if (bad.length) {
  console.log("ISSUES", bad.length);
  process.exitCode = 0; // report only; gates decide
}
