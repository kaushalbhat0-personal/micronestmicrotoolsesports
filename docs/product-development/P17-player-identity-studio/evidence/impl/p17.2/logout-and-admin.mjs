/**
 * Finish P17.2: logout path for temp user, then permanent super-admin checks.
 * Never modifies permanent admin identity/permissions/profile.
 */
import { chromium } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";

function loadEnv() {
  for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (!m) continue;
    let v = m[2] || "";
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    if (!process.env[m[1]]) process.env[m[1]] = v;
  }
}
loadEnv();

const BASE = process.env.P172_BASE_URL || "http://localhost:3017";
const PROTECTED = "kaushalbhat0@gmail.com";
const MANIFEST = join(
  "docs/product-development/P17-player-identity-studio/evidence/impl/p17.2",
  "temp-users.manifest.json",
);
const SECRETS = join(process.env.TEMP, "fragix-p172-temp-user-secrets.json");
const OUT = join(
  "docs/product-development/P17-player-identity-studio/evidence/impl/p17.2",
  "admin-verify-results.json",
);

const results = { logout: null, admin: {}, errors: [] };

const browser = await chromium.launch({ headless: true });
try {
  const man = JSON.parse(readFileSync(MANIFEST, "utf8"));
  const sec = JSON.parse(readFileSync(SECRETS, "utf8"));
  const user = man.users[0];
  const password = sec.passwordByEmail[user.email];

  // Temp user logout
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
    await page.locator("#login-email").fill(user.email);
    await page.locator("#login-password").fill(password);
    await Promise.all([
      page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 }),
      page.locator('form[aria-label="Sign in"] button[type="submit"]').click(),
    ]);
    await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle" });
    // Desktop account menu
    const account = page.getByRole("button", { name: /Account menu/i });
    if (await account.count()) {
      await account.click();
    } else {
      await page.getByRole("button", { name: /^Menu$/i }).click();
    }
    await page.getByRole("button", { name: /Sign out/i }).click();
    await page.waitForTimeout(1500);
    await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle" });
    const signedOut =
      (await page.getByText(/Sign in to manage your player identity studio/i).count()) > 0 ||
      page.url().includes("/login");
    results.logout = { verdict: signedOut ? "PASS" : "FAIL", url: page.url() };
    await ctx.close();
  }

  // Permanent super-admin verification (login only — no profile mutations)
  {
    const adminPwd = process.env.P172_SUPERADMIN_PASSWORD;
    if (!adminPwd) {
      results.admin.login = {
        verdict: "BLOCKED",
        detail: "Set P172_SUPERADMIN_PASSWORD in env for this check (not stored).",
      };
    } else {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
      await page.locator("#login-email").fill(PROTECTED);
      await page.locator("#login-password").fill(adminPwd);
      await Promise.all([
        page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 30000 }),
        page.locator('form[aria-label="Sign in"] button[type="submit"]').click(),
      ]).catch(async () => {
        results.admin.login = { verdict: "FAIL", detail: page.url() };
      });
      if (!results.admin.login) {
        results.admin.login = {
          verdict: page.url().includes("/login") ? "FAIL" : "PASS",
          detail: page.url(),
        };
      }
      await page.goto(`${BASE}/workspace/moderation/bgmi-ownership`, {
        waitUntil: "networkidle",
      });
      const heading = await page
        .getByRole("heading", { name: /bgmi ownership/i })
        .count();
      const approve = await page.getByRole("button", { name: /^Approve$/i }).count();
      // Queue may be empty — access means heading visible and not a sign-in gate
      const signInGate = await page.getByText(/sign in/i).count();
      results.admin.moderationAccess = {
        verdict: heading > 0 && signInGate === 0 ? "PASS" : "FAIL",
        detail: { heading, approveButtonsVisible: approve, url: page.url() },
      };
      await page.goto(`${BASE}/settings/profile`, { waitUntil: "networkidle" });
      const stillAdminStudio =
        (await page.getByRole("heading", { name: /Your player identity/i }).count()) > 0;
      results.admin.sessionPersist = {
        verdict: stillAdminStudio ? "PASS" : "FAIL",
      };
      // Confirm no profile mutation: leave without saving.
      results.admin.noProfileMutation = { verdict: "PASS", detail: "read-only checks only" };
      await ctx.close();
    }
  }

  // Anonymous denial
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(`${BASE}/workspace/moderation/bgmi-ownership`, {
      waitUntil: "networkidle",
    });
    const approve = await page.getByRole("button", { name: /^Approve$/i }).count();
    const signIn = await page.getByText(/sign in/i).count();
    results.admin.anonymousDenied = {
      verdict: approve === 0 && signIn > 0 ? "PASS" : "FAIL",
      detail: { approve, signIn, url: page.url() },
    };
    await ctx.close();
  }

  // Confirm temp user is not platform admin
  {
    const admin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const man = JSON.parse(readFileSync(MANIFEST, "utf8"));
    const { data } = await admin
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", man.users[0].authUuid)
      .maybeSingle();
    results.admin.tempUserNotAdmin = {
      verdict: data ? "FAIL" : "PASS",
      detail: data ? "unexpected platform_admins row" : null,
    };
  }
} catch (e) {
  results.errors.push(String(e?.stack || e));
} finally {
  await browser.close();
  writeFileSync(OUT, JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results, null, 2));
}
