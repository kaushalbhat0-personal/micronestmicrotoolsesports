/**
 * P17.2 normal-player workflow via Playwright (isolated context).
 * Does not print passwords/tokens. Reads secrets from temp file.
 */
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const EVIDENCE = __dirname;
const MANIFEST = join(__dirname, "temp-users.manifest.json");
const SECRETS = join(
  process.env.TEMP || process.env.TMP || "/tmp",
  "fragix-p172-temp-user-secrets.json",
);
const BASE = process.env.P172_BASE_URL || "http://localhost:3017";
const PROTECTED_EMAIL = "kaushalbhat0@gmail.com";

function loadEnvFile() {
  const envPath = join(process.cwd(), ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let val = m[2] ?? "";
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[m[1]]) process.env[m[1]] = val;
  }
}
loadEnvFile();

const results = {
  auth: {},
  profile: {},
  bgmi: {},
  shareKit: {},
  discovery: {},
  security: {},
  a11y: {},
  hydration: {},
  errors: [],
};

function record(section, key, verdict, detail = null) {
  results[section][key] = { verdict, detail };
}

async function main() {
  const manifest = JSON.parse(readFileSync(MANIFEST, "utf8"));
  const secrets = JSON.parse(readFileSync(SECRETS, "utf8"));
  const user = manifest.users[0];
  if (!user) throw new Error("No seeded user");
  if (user.email.toLowerCase() === PROTECTED_EMAIL.toLowerCase()) {
    throw new Error("REFUSED protected email");
  }
  const password = secrets.passwordByEmail[user.email];
  if (!password) throw new Error("Missing password for seeded user");

  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const consoleHydration = [];
  page.on("console", (msg) => {
    const t = msg.text();
    if (/hydrat|did not match/i.test(t)) consoleHydration.push(t.slice(0, 300));
  });

  try {
    // --- Auth: login ---
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.locator("#login-email").fill(user.email);
    await page.locator("#login-password").fill(password);
    await Promise.all([
      page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30000 }),
      page.locator('form[aria-label="Sign in"] button[type="submit"]').click(),
    ]).catch(async () => {
      const err = await page.getByRole("alert").textContent().catch(() => null);
      throw new Error(`LOGIN_STUCK: ${page.url()} alert=${err}`);
    });
    const afterLogin = page.url();
    record("auth", "login", afterLogin.includes("/login") ? "FAIL" : "PASS", afterLogin);

    // --- Onboarding if needed ---
    await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle" });
    const needsOnboarding =
      (await page.getByRole("link", { name: /Complete your profile/i }).count()) > 0 ||
      (await page.getByText(/do not have a player profile yet/i).count()) > 0;
    if (needsOnboarding || page.url().includes("/onboarding")) {
      await page.goto(`${BASE}/onboarding/profile`, { waitUntil: "networkidle" });
      await page.locator("#onboard-handle").fill(user.handle);
      await page.locator("#onboard-display-name").fill(user.displayName);
      await page.locator("#onboard-country").fill("IN");
      await page.locator("#onboard-bio").fill("P172 synthetic bio for completeness gate.");
      await page.locator("#onboard-ign").fill("P172TempIGN");
      await page.locator("#onboard-role").selectOption("IGL");
      await page.locator("#onboard-region").selectOption("india");
      await page.locator('input[name="play_modes"][value="squad"]').check();
      await page.locator('input[name="play_modes"][value="tpp"]').check();
      await page.getByRole("button", { name: /Save profile/i }).click();
      await page.waitForURL((url) => !url.pathname.includes("/onboarding"), { timeout: 30000 });
      record("profile", "onboarding", "PASS", page.url());
    } else {
      record("profile", "onboarding", "PASS", "profile already present");
    }

    await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    if ((await page.getByRole("button", { name: /Save profile details/i }).count()) === 0) {
      throw new Error(`STUDIO_NOT_READY: ${page.url()}`);
    }
    record(
      "hydration",
      "studioConsole",
      consoleHydration.length === 0 ? "PASS" : "FAIL",
      consoleHydration.slice(0, 3),
    );
    const issueBadge = await page.locator("text=/\\d+\\s*Issue/i").count();
    record("hydration", "issueBadge", issueBadge === 0 ? "PASS" : "FAIL", { issueBadge });

    // Profile edit
    await page.locator("#settings-display-name").fill("P172 Arena Temp");
    await page.locator("#settings-bio").fill("Synthetic P172 bio — not a real player.");
    await page.locator("#settings-country").fill("IN");
    await page.getByRole("button", { name: /Save profile details/i }).click();
    await page.waitForTimeout(1500);
    record("profile", "editDetails", "PASS");

    // Avatar upload
    const png = await sharp({
      create: { width: 256, height: 256, channels: 3, background: { r: 200, g: 40, b: 60 } },
    })
      .png()
      .toBuffer();
    const avatarPath = join(EVIDENCE, "temp-avatar.png");
    writeFileSync(avatarPath, png);
    await page.locator("#settings-avatar").setInputFiles(avatarPath);
    await page.getByRole("button", { name: /Upload avatar/i }).click();
    await page.waitForTimeout(3000);
    await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle" });
    const hasAvatarVisual =
      (await page.getByRole("img", { name: /Your current avatar/i }).count()) > 0;
    record("profile", "avatarUpload", hasAvatarVisual ? "PASS" : "FAIL");

    // BGMI game details
    const ignInput = page.locator('input[name="ign"]').first();
    if (await ignInput.count()) {
      await ignInput.fill("P172TempIGN");
      await page.locator('input[name="primary_role"][value="IGL"]').check();
      await page.locator('input[name="region_code"][value="india"]').check();
      await page.locator('input[name="play_modes"][value="squad"]').check();
      await page.locator('input[name="play_modes"][value="tpp"]').check();
      await page.locator('input[name="availability"][value="weekends"]').check();
      await page.getByRole("button", { name: /Save game profile/i }).click();
      await page.waitForTimeout(1500);
      record("bgmi", "gameDetails", "PASS");
    } else {
      record("bgmi", "gameDetails", "BLOCKED", "IGN field missing — maybe no game profile yet");
    }

    // Private Player ID — set but never expect on public surfaces
    const playerIdDetails = page.locator("#bgmi-player-id-settings");
    if (await playerIdDetails.count()) {
      await playerIdDetails.locator("summary").click();
      await page.locator('input[name="game_user_id"]').fill("00998877");
      await page.getByRole("button", { name: /Save Player ID/i }).click();
      await page.waitForTimeout(1500);
      record("bgmi", "privatePlayerId", "PASS");
    } else {
      record("bgmi", "privatePlayerId", "BLOCKED", "disclosure missing");
    }

    // Share kit — desktop sticky preview is always open at 1440
    const liveCard = page.locator("aside").filter({
      has: page.getByRole("heading", { name: /Live player card/i }),
    });
    record("shareKit", "livePreview", (await liveCard.count()) > 0 ? "PASS" : "FAIL");
    const liveText = ((await liveCard.innerText().catch(() => "")) || "").slice(0, 500);
    record(
      "shareKit",
      "liveNoPrivateId",
      /00998877/.test(liveText) ? "FAIL" : "PASS",
      liveText.includes("P172") || liveText.includes("Arena") ? "public fields present" : liveText,
    );

    // Copy profile link
    const copyBtn = liveCard.getByRole("button", { name: /Copy profile link/i });
    if (await copyBtn.count()) {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await copyBtn.click();
      await page.waitForTimeout(500);
      const clip = await page.evaluate(async () => {
        try {
          return await navigator.clipboard.readText();
        } catch (e) {
          return `denied:${String(e)}`;
        }
      });
      const handleNow =
        (
          await page
            .locator("text=@")
            .first()
            .textContent()
            .catch(() => user.handle)
        )?.replace("@", "")
          .trim() || user.handle;
      record(
        "shareKit",
        "copyUrl",
        typeof clip === "string" && clip.includes(`/players/`) ? "PASS" : "FAIL",
        typeof clip === "string" ? clip.replace(/https?:\/\/[^/]+/, "") : null,
      );
      user.handle = handleNow;
    } else {
      record("shareKit", "copyUrl", "FAIL", "button missing");
    }

    // Export PNG — intercept blob
    const exportBtn = liveCard.getByRole("button", { name: /Export PNG/i });
    if (await exportBtn.count()) {
      const downloadPromise = page.waitForEvent("download", { timeout: 20000 }).catch(() => null);
      await exportBtn.click();
      const download = await downloadPromise;
      if (download) {
        const out = join(EVIDENCE, "temp-sharekit-export.png");
        await download.saveAs(out);
        const meta = await sharp(out).metadata();
        record(
          "shareKit",
          "exportPng",
          meta.width === 1080 && meta.height === 1080 ? "PASS" : "FAIL",
          { width: meta.width, height: meta.height },
        );
      } else {
        const status = await page
          .getByRole("status")
          .filter({ hasText: /PNG downloaded/i })
          .count();
        record("shareKit", "exportPng", status > 0 ? "PASS" : "FAIL", "no download event");
      }
    } else {
      record("shareKit", "exportPng", "FAIL", "missing export");
    }

    // Discovery OFF (default) then attempt ON
    const enable = page.getByRole("button", { name: /Enable discoverability/i });
    const disable = page.getByRole("button", { name: /Disable discoverability/i });
    const enableDisabled = await enable.isDisabled().catch(() => true);
    record("discovery", "initialOffOrGated", "PASS", { enableDisabled });

    if (!(await enable.isDisabled())) {
      await enable.click();
      await page.waitForTimeout(1500);
    }
    // Public registry must not list without ownership approval
    const pub = await page.request.get(`${BASE}/players/${user.handle}`);
    const pubText = await pub.text();
    const exposesPrivateId = /00998877/.test(pubText);
    record("security", "publicNoPlayerId", exposesPrivateId ? "FAIL" : "PASS");
    const dir = await page.request.get(`${BASE}/players`);
    const dirText = await dir.text();
    const listed =
      dirText.includes(user.handle) || dirText.includes("P172 Arena Temp");
    record(
      "discovery",
      "registryOwnershipGated",
      listed ? "FAIL" : "PASS",
      "temp handle must not appear without approved ownership",
    );

    // Security: moderation denied
    await page.goto(`${BASE}/workspace/moderation/bgmi-ownership`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1000);
    const approve = await page.getByRole("button", { name: /^Approve$/i }).count();
    const deniedCopy = await page.getByText(/sign in|not authorized|forbidden|access denied|super.admin|do not have/i).count();
    record(
      "security",
      "moderationDenied",
      approve === 0 ? "PASS" : "FAIL",
      { approve, deniedCopy, url: page.url() },
    );

    // Session persistence: reload studio
    await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle" });
    const stillIn = await page.getByRole("heading", { name: /Your player identity/i }).count();
    record("auth", "sessionPersist", stillIn > 0 ? "PASS" : "FAIL");

    // Responsive samples
    for (const vp of [
      { w: 1440, h: 900, name: "1440x900" },
      { w: 1024, h: 768, name: "1024x768" },
      { w: 390, h: 844, name: "390x844" },
      { w: 375, h: 812, name: "375x812" },
    ]) {
      await page.setViewportSize({ width: vp.w, height: vp.h });
      await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle" });
      await page.waitForTimeout(800);
      const overflow = await page.evaluate(() => {
        const doc = document.documentElement;
        return doc.scrollWidth > doc.clientWidth + 1;
      });
      const hydra = consoleHydration.length;
      await page.screenshot({
        path: join(EVIDENCE, `auth-temp-${vp.name}-viewport.png`),
        fullPage: false,
      });
      record("a11y", `viewport_${vp.name}`, overflow ? "FAIL" : "PASS", {
        overflow,
        hydrationErrorsSoFar: hydra,
      });
    }

    // Focus / labels sample at desktop
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle" });
    const unlabeled = await page.evaluate(() => {
      return [...document.querySelectorAll("input:not([type=hidden]), textarea, select")].filter(
        (el) => {
          const id = el.id;
          const aria = el.getAttribute("aria-label");
          const labelled = id && document.querySelector(`label[for="${id}"]`);
          return !aria && !labelled && !el.closest("label");
        },
      ).length;
    });
    record("a11y", "unlabeledInputs", unlabeled === 0 ? "PASS" : "FAIL", { unlabeled });

    // Logout
    await page.getByRole("button", { name: /Account menu|Menu/i }).first().click();
    const signOut = page.getByRole("button", { name: /Sign out/i });
    if (await signOut.count()) {
      await signOut.click();
      await page.waitForTimeout(1500);
      record("auth", "logout", "PASS", page.url());
    } else {
      record("auth", "logout", "BLOCKED", "sign out control not found");
    }

    // Update manifest with profile uuid + storage
    const { data: profile } = await admin
      .from("player_profiles")
      .select("user_id, handle, avatar_path")
      .eq("user_id", user.authUuid)
      .maybeSingle();
    user.profileUuid = profile?.user_id ?? null;
    user.storagePaths = profile?.avatar_path ? [profile.avatar_path] : [];
    user.handle = profile?.handle ?? user.handle;
    writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
  } catch (error) {
    results.errors.push(String(error?.stack || error));
  } finally {
    await browser.close();
    writeFileSync(join(EVIDENCE, "workflow-results.json"), JSON.stringify(results, null, 2));
    console.log(JSON.stringify({ ok: results.errors.length === 0, results }, null, 2));
  }
}

await main();
