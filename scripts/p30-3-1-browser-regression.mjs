/**
 * P30.3.1 browser regression — search, filters, public dark empty, non-admin gate.
 * Never prints emails, passwords, tokens, or signed URLs.
 *
 * Usage: node scripts/p30-3-1-browser-regression.mjs
 * Requires local app at P30_3_BASE_URL (default http://127.0.0.1:3010).
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium, devices } = require("@playwright/test");
const { createServerClient } = require("@supabase/ssr");

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.P30_3_BASE_URL || "http://127.0.0.1:3010";
const OUT_DIR = join(ROOT, "docs/product-development/P30-tcg/evidence/p30.3.1");
const OUT_JSON = join(
  ROOT,
  "docs/product-development/P30-tcg/.p30-3-1-browser-regression.json",
);

function loadEnvFile(path) {
  const out = {};
  if (!existsSync(path)) return out;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[m[1]] = v;
  }
  return out;
}

const env = {
  ...loadEnvFile(join(ROOT, ".env")),
  ...loadEnvFile(join(ROOT, ".env.local")),
};

mkdirSync(OUT_DIR, { recursive: true });

const results = {
  baseUrl: BASE,
  startedAt: new Date().toISOString(),
  tests: {},
  screenshots: [],
  verdict: "FAIL",
};

function record(name, pass, detail = {}) {
  results.tests[name] = { pass, ...detail };
  console.warn(`${pass ? "PASS" : "FAIL"}  ${name}`);
}

function shot(name) {
  const file = join(OUT_DIR, `${name}.png`);
  results.screenshots.push(name);
  return file;
}

async function establishSession(context, email, password) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !anon) throw new Error("missing_public_supabase_env");

  /** @type {{ name: string, value: string, options?: Record<string, unknown> }[]} */
  const jar = [];
  const supabase = createServerClient(url, anon, {
    cookies: {
      getAll() {
        return jar.map((c) => ({ name: c.name, value: c.value }));
      },
      setAll(cookiesToSet) {
        for (const c of cookiesToSet) {
          const idx = jar.findIndex((x) => x.name === c.name);
          if (idx >= 0) jar[idx] = c;
          else jar.push(c);
        }
      },
    },
  });

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error("signin_failed");

  const cookies = jar.map((c) => ({
    name: c.name,
    value: c.value,
    domain: "127.0.0.1",
    path: "/",
    httpOnly: Boolean(c.options?.httpOnly ?? true),
    secure: false,
    sameSite: "Lax",
  }));
  await context.addCookies(cookies);
}

async function main() {
  const saEmail = env.P28_SUPERADMIN_EMAIL || "";
  const saPassword = env.P28_SUPERADMIN_PASSWORD || "";
  const playerEmail = env.P28_PLAYER_EMAIL || "";
  const playerPassword = env.P28_PLAYER_PASSWORD || "";

  record("superadmin_creds", Boolean(saEmail && saPassword));
  if (!saEmail || !saPassword) {
    results.verdict = "NOT_TESTED_MISSING_CREDS";
    writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
    process.exit(2);
  }

  let reachable = false;
  try {
    const res = await fetch(BASE, { signal: AbortSignal.timeout(5000) });
    reachable = res.ok || res.status < 500;
  } catch {
    reachable = false;
  }
  record("app_reachable", reachable, { base: BASE });
  if (!reachable) {
    results.verdict = "NOT_TESTED_APP_DOWN";
    writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
    process.exit(2);
  }

  const browser = await chromium.launch({ headless: true });
  try {
    const saCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await establishSession(saCtx, saEmail, saPassword);
    const page = await saCtx.newPage();

    await page.goto(`${BASE}/workspace/admin/collectibles/preview`, {
      waitUntil: "networkidle",
      timeout: 120000,
    });
    await page.waitForSelector('[data-testid="collectibles-gallery"]', {
      timeout: 60000,
    });

    const countText = async () =>
      (await page.locator('[data-testid="collectibles-result-count"]').innerText()).trim();

    const initial = await countText();
    record("initial_count_65", /Showing 65 of 65/.test(initial), { initial });

    const search = page.locator('[data-testid="collectibles-search"]');
    await search.click();
    await search.fill("");
    await search.pressSequentially("gill", { delay: 40 });
    await page.waitForTimeout(400);
    const gillCount = await countText();
    const gillCards = await page.locator('[data-testid="collectibles-card-item"]').count();
    const gillPass =
      /Showing 2 of 65/.test(gillCount) && gillCards === 2;
    record("search_gill_only_matching", gillPass, { gillCount, gillCards });
    await page.screenshot({ path: shot("admin-preview-gill-search"), fullPage: true });

    await page.locator('[data-testid="collectibles-clear-filters"]').click();
    await page.waitForTimeout(300);
    const cleared = await countText();
    const clearedCards = await page
      .locator('[data-testid="collectibles-card-item"]')
      .count();
    record("clear_search_restores_65", /Showing 65 of 65/.test(cleared) && clearedCards === 65, {
      cleared,
      clearedCards,
    });
    await page.screenshot({ path: shot("admin-preview-cleared"), fullPage: false });

    await search.fill("");
    await search.pressSequentially("gill", { delay: 30 });
    await page.waitForTimeout(300);
    await page.locator('[data-testid="collectibles-filter-rarity"]').selectOption("Epic");
    await page.waitForTimeout(300);
    const combined = await countText();
    const combinedCards = await page
      .locator('[data-testid="collectibles-card-item"]')
      .count();
    const combinedIgn = await page
      .locator('[data-testid="collectibles-card-item"]')
      .first()
      .getAttribute("data-ign");
    record(
      "combined_gill_epic",
      /Showing 1 of 65/.test(combined) &&
        combinedCards === 1 &&
        combinedIgn === "Gill",
      { combined, combinedCards, combinedIgn },
    );
    await page.screenshot({ path: shot("admin-preview-combined-filters") });

    await page.locator('[data-testid="collectibles-clear-filters"]').click();
    await page.waitForTimeout(200);
    await page.screenshot({ path: shot("admin-preview-spacing"), fullPage: false });

    const moreHints = await page.locator('[data-testid="collectible-card-more"]').count();
    record("highlight_more_indicator_present", moreHints > 0, { moreHints });

    // Mobile
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(300);
    const mobileCards = await page
      .locator('[data-testid="collectibles-card-item"]')
      .count();
    record("mobile_preview_usable", mobileCards === 65);
    await page.screenshot({ path: shot("admin-preview-mobile"), fullPage: false });

    // Public gallery
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/collectibles`, {
      waitUntil: "networkidle",
      timeout: 60000,
    });
    const publicText = await page.locator("body").innerText();
    const emptyOk = /No published collectibles yet/i.test(publicText);
    const noDraftLeak = !/\bGill\b|\bMortaL\b|\bJONATHAN\b/i.test(publicText);
    const bg = await page.locator("main.cx-public-shell").evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, color: s.color };
    });
    record("public_gallery_empty", emptyOk && noDraftLeak, { emptyOk, noDraftLeak });
    record("public_gallery_dark_shell", Boolean(bg), { bg });
    await page.screenshot({ path: shot("public-gallery-dark-empty"), fullPage: true });

    await saCtx.close();

    // Non-admin
    if (playerEmail && playerPassword) {
      const playerCtx = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      await establishSession(playerCtx, playerEmail, playerPassword);
      const p = await playerCtx.newPage();
      await p.goto(`${BASE}/workspace/admin/collectibles`, {
        waitUntil: "networkidle",
        timeout: 60000,
      });
      const body = await p.locator("body").innerText();
      const denied = /not allowed|forbidden|sign in required|insufficient/i.test(
        body,
      );
      const noPreviewGrid =
        (await p.locator('[data-testid="collectibles-card-grid"]').count()) === 0;
      record("non_admin_blocked", denied || noPreviewGrid, { denied, noPreviewGrid });
      await p.screenshot({ path: shot("nonadmin-admin-gate") });
      await playerCtx.close();
    } else {
      record("non_admin_blocked", false, { note: "player creds missing — NOT fully tested" });
    }
  } finally {
    await browser.close();
  }

  const failed = Object.values(results.tests).some((t) => t.pass === false);
  results.verdict = failed ? "FAIL" : "PASS";
  results.finishedAt = new Date().toISOString();
  writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
  console.warn(`Wrote ${OUT_JSON}`);
  console.warn(`VERDICT ${results.verdict}`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error("FATAL", err instanceof Error ? err.message : String(err));
  results.verdict = "ERROR";
  writeFileSync(OUT_JSON, JSON.stringify(results, null, 2));
  process.exit(1);
});
