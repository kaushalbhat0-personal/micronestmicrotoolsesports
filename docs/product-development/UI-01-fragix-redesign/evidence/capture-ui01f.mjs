/**
 * UI-01F production capture — responsive viewports + overflow probe.
 * Usage: node docs/product-development/UI-01-fragix-redesign/evidence/capture-ui01f.mjs
 */
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.FRAGIX_BASE_URL ?? "https://micronestmicrotoolsesports.vercel.app";
const OUT = __dirname;

const VIEWPORTS = [
  { name: "1440", width: 1440, height: 900 },
  { name: "1024", width: 1024, height: 768 },
  { name: "768", width: 768, height: 1024 },
  { name: "390", width: 390, height: 844 },
  { name: "360", width: 360, height: 800 },
];

const ROUTES = [
  { id: "home", path: "/" },
  { id: "tournaments", path: "/tournaments" },
  { id: "players", path: "/players" },
  { id: "organizers", path: "/organizers" },
  { id: "login", path: "/login" },
];

async function probeOverflow(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const scrollWidth = Math.max(doc.scrollWidth, body.scrollWidth);
    const clientWidth = doc.clientWidth;
    const offenders = [];
    for (const el of document.querySelectorAll("body *")) {
      const rect = el.getBoundingClientRect();
      if (rect.width > clientWidth + 1) {
        const tag = el.tagName.toLowerCase();
        const cls = typeof el.className === "string" ? el.className.slice(0, 80) : "";
        offenders.push({ tag, cls, width: Math.round(rect.width) });
        if (offenders.length >= 8) break;
      }
    }
    return {
      clientWidth,
      scrollWidth,
      overflowPx: Math.max(0, scrollWidth - clientWidth),
      offenders,
    };
  });
}

async function auditA11yBasics(page) {
  return page.evaluate(() => {
    const images = [...document.querySelectorAll("img")].map((img) => ({
      src: (img.currentSrc || img.src || "").slice(0, 120),
      alt: img.getAttribute("alt"),
      complete: img.complete,
      naturalWidth: img.naturalWidth,
    }));
    const broken = images.filter((i) => i.complete && i.naturalWidth === 0);
    const missingAlt = images.filter((i) => i.alt === null);
    const h1 = [...document.querySelectorAll("h1")].map((h) => h.textContent?.trim() ?? "");
    const landmarks = {
      banner: document.querySelectorAll("header, [role='banner']").length,
      main: document.querySelectorAll("main, [role='main']").length,
      contentinfo: document.querySelectorAll("footer, [role='contentinfo']").length,
      nav: document.querySelectorAll("nav, [role='navigation']").length,
    };
    const buttonsWithoutName = [...document.querySelectorAll("button")].filter((b) => {
      const label =
        b.getAttribute("aria-label") ||
        b.getAttribute("aria-labelledby") ||
        b.textContent?.trim() ||
        "";
      return label.length === 0;
    }).length;
    const spotlight = {
      present: Boolean(document.body.innerText.includes("Player spotlight")),
      empty: Boolean(document.body.innerText.includes("Be the first player featured on FRAGIX.")),
      fictional: Boolean(document.body.innerText.includes("Fictional showcase")),
      carousel: Boolean(document.querySelector('[aria-roledescription="carousel"]')),
      pause: Boolean(document.querySelector('button[aria-label*="Pause"], button[aria-pressed]')),
    };
    const logoImgs = images.filter((i) => i.src.includes("fragix-logo"));
    return { images: images.length, broken, missingAlt, h1, landmarks, buttonsWithoutName, spotlight, logoImgs };
  });
}

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const report = { base: BASE, capturedAt: new Date().toISOString(), pages: [] };

for (const route of ROUTES) {
  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height },
      reducedMotion: "reduce",
    });
    const url = `${BASE}${route.path}`;
    const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(800);
    const file = `ui01f-${route.id}-${vp.name}.png`;
    await page.screenshot({ path: path.join(OUT, file), fullPage: false });
    const overflow = await probeOverflow(page);
    const a11y = route.id === "home" && (vp.name === "1440" || vp.name === "390")
      ? await auditA11yBasics(page)
      : null;
    report.pages.push({
      route: route.id,
      path: route.path,
      viewport: vp.name,
      status: response?.status() ?? null,
      screenshot: file,
      overflow,
      ...(a11y ? { a11y } : {}),
    });
    console.log(`${route.id}@${vp.name} status=${response?.status()} overflow=${overflow.overflowPx}px → ${file}`);
    await page.close();
  }
}

// Footer + hero full-page home desktop for brand/logo proof
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await page.waitForSelector('img[src*="fragix-logo"]', { timeout: 15_000 });
  await page.screenshot({ path: path.join(OUT, "ui01f-home-logo-header-hero-1440.png"), fullPage: false });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, "ui01f-home-footer-1440.png"), fullPage: false });
  await page.close();
}

const fs = await import("node:fs/promises");
await fs.writeFile(path.join(OUT, "ui01f-capture-report.json"), JSON.stringify(report, null, 2));
console.log(`wrote ${path.join(OUT, "ui01f-capture-report.json")}`);
await browser.close();
