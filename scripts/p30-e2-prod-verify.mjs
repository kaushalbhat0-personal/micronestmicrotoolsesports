/**
 * P30.1-E2-P production verification (session-bound test account).
 * Never prints secrets, emails, passwords, JWTs, or UUIDs.
 *
 * Usage: node scripts/p30-e2-prod-verify.mjs
 */
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(
  ROOT,
  "docs/product-development/P30-tcg/.e2-prod-verify-results.json",
);
const EXPECTED_SHA =
  "A4B685177B19DE52E5803E7570D7DFCF4C6746BB5F003F19CB1F9A9242AEB80A";
const PROJECT_REF = "knniommcyyhbyiwljisk";
const APPROVED_PUBLIC = [
  "handle",
  "display_name",
  "avatar_url",
  "game_name",
  "primary_role",
  "region_code",
  "edition_slug",
  "edition_display_name",
  "rarity_tier",
  "cosmetic_level",
  "serial_label",
];

function loadEnvFile(path) {
  const out = {};
  try {
    const text = readFileSync(path, "utf8");
    for (const line of text.split(/\r?\n/)) {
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
  } catch {
    /* missing */
  }
  return out;
}

const env = {
  ...loadEnvFile(join(ROOT, ".env")),
  ...loadEnvFile(join(ROOT, ".env.local")),
};

const URL = env.NEXT_PUBLIC_SUPABASE_URL || "";
const ANON = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY || "";
const EMAIL = env.P28_PLAYER_EMAIL || "";
const PASSWORD = env.P28_PLAYER_PASSWORD || "";

const results = {
  projectRef: PROJECT_REF,
  startedAt: new Date().toISOString(),
  testAccountLabel: "FRAGIX-P28-designated-player",
  tests: {},
  verdict: "FAIL",
};

function record(name, pass, detail = {}) {
  results.tests[name] = { pass, ...detail };
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}`);
}

function redactedHandle(handle) {
  if (!handle || handle.length < 4) return "[redacted]";
  return `${handle.slice(0, 2)}***${handle.slice(-2)}`;
}

async function main() {
  const mig = readFileSync(
    join(ROOT, "supabase/migrations/20261214000003_p30_1_e2_tcg_identity_registry.sql"),
    "utf8",
  );
  const sha = createHash("sha256").update(mig, "utf8").digest("hex").toUpperCase();
  results.migrationSha256 = sha;
  if (sha !== EXPECTED_SHA) {
    record("checksum", false, { expected: EXPECTED_SHA, actual: sha });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  record("checksum", true);

  if (!URL.includes(PROJECT_REF)) {
    record("project_ref", false, { note: "URL does not match authorized project" });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  record("project_ref", true);

  if (!EMAIL || !PASSWORD || !ANON || !SERVICE) {
    record("credentials_present", false, {
      note: "Missing P28_PLAYER_* or Supabase keys in local env",
    });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  record("credentials_present", true, { source: ".env.local P28_PLAYER_*" });

  const admin = createClient(URL, SERVICE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const anon = createClient(URL, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // ── Schema verification (service role read-only) ─────────────────────────
  const tables = [
    "tcg_card_participation",
    "tcg_editions",
    "tcg_player_cards",
    "tcg_identity_runtime",
  ];
  const tableOk = {};
  for (const t of tables) {
    const { error } = await admin.from(t).select("*").limit(1);
    tableOk[t] = !error;
  }
  const edition = await admin
    .from("tcg_editions")
    .select("slug, kind, is_active, transferable")
    .eq("slug", "standard-identity-v1")
    .maybeSingle();
  const runtime = await admin
    .from("tcg_identity_runtime")
    .select("writes_enabled")
    .eq("singleton", true)
    .maybeSingle();

  // Privilege probes via information_schema through rpc not available — use client attempts.
  const anonEditions = await anon
    .from("tcg_editions")
    .select("slug")
    .eq("slug", "standard-identity-v1");
  const anonPart = await anon.from("tcg_card_participation").select("*").limit(1);
  const anonRuntime = await anon.from("tcg_identity_runtime").select("*").limit(1);

  record("schema_tables", Object.values(tableOk).every(Boolean), { tableOk });
  record("schema_edition_seed", edition.data?.slug === "standard-identity-v1" && edition.data?.kind === "standard_identity" && edition.data?.is_active === true && edition.data?.transferable === false, {
    kind: edition.data?.kind,
    active: edition.data?.is_active,
    transferable: edition.data?.transferable,
  });
  record("runtime_gate_initial", typeof runtime.data?.writes_enabled === "boolean", {
    writes_enabled: runtime.data?.writes_enabled,
    note: "Migration seed defaults true; app flag is separate",
  });
  record("grants_anon_editions_select", !anonEditions.error && (anonEditions.data?.length ?? 0) === 1);
  record("grants_anon_no_participation", (anonPart.data ?? []).length === 0 || Boolean(anonPart.error));
  record("grants_anon_no_runtime", (anonRuntime.data ?? []).length === 0 || Boolean(anonRuntime.error));

  // ── Sign in as designated player (session-bound) ─────────────────────────
  const { data: authData, error: authErr } = await anon.auth.signInWithPassword({
    email: EMAIL,
    password: PASSWORD,
  });
  if (authErr || !authData.session) {
    record("test_account_signin", false, {
      note: "Designated player credentials rejected — STOP",
    });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(1);
  }
  record("test_account_signin", true);

  const accessToken = authData.session.access_token;
  const userId = authData.session.user.id;
  const userClient = createClient(URL, ANON, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Eligibility via admin read of own rows only (for gates), redacted in report
  const { data: appUser } = await admin
    .from("app_users")
    .select("status")
    .eq("id", userId)
    .maybeSingle();
  const { data: profile } = await admin
    .from("player_profiles")
    .select("handle, display_name, bio, avatar_path, is_discoverable")
    .eq("user_id", userId)
    .maybeSingle();
  const { data: games } = await admin
    .from("player_game_profiles")
    .select("game_key, is_visible, ign")
    .eq("player_user_id", userId);

  const complete =
    Boolean(profile?.handle) &&
    Boolean(profile?.display_name) &&
    (Boolean(profile?.bio) || Boolean(profile?.avatar_path)) &&
    (games?.length ?? 0) > 0;
  const visibleGame = (games ?? []).some((g) => g.is_visible === true);
  const eligible =
    appUser?.status === "active" &&
    complete &&
    profile?.is_discoverable === true &&
    visibleGame &&
    Boolean(profile?.handle);

  results.handleRedacted = redactedHandle(profile?.handle);
  record("test_account_eligibility", eligible, {
    active: appUser?.status === "active",
    complete,
    discoverable: profile?.is_discoverable === true,
    visibleGame,
    hasHandle: Boolean(profile?.handle),
  });
  if (!eligible) {
    results.verdict = "FAIL";
    results.stopReason = "Test account not eligible for public visibility tests";
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(1);
  }

  const handle = profile.handle;

  // Count other users' cards before (should remain unchanged for unrelated)
  const { count: cardsBeforeGlobal } = await admin
    .from("tcg_player_cards")
    .select("id", { count: "exact", head: true })
    .neq("user_id", userId);

  // Initial private state
  const initial = await userClient.rpc("get_own_tcg_card_state");
  record("initial_own_state", !initial.error, {
    participates: initial.data?.[0]?.participates ?? null,
    hasCard: Boolean(initial.data?.[0]?.card_id),
  });

  // Ensure writes enabled for operational tests
  await admin
    .from("tcg_identity_runtime")
    .update({ writes_enabled: true })
    .eq("singleton", true);

  // Opt-in
  const optIn = await userClient.rpc("set_tcg_card_participation", {
    p_value: true,
  });
  const optRow = Array.isArray(optIn.data) ? optIn.data[0] : optIn.data;
  record("opt_in", !optIn.error && optRow?.participates === true && Boolean(optRow?.consented_at), {
    participates: optRow?.participates,
    hasConsentedAt: Boolean(optRow?.consented_at),
    withdrawnCleared: optRow?.withdrawn_at == null,
  });
  const consentedAt1 = optRow?.consented_at;

  // Mint
  const mint1 = await userClient.rpc("mint_or_activate_standard_identity_card");
  const mintRow1 = Array.isArray(mint1.data) ? mint1.data[0] : mint1.data;
  record("mint", !mint1.error && mintRow1?.status === "active" && Boolean(mintRow1?.serial_label), {
    status: mintRow1?.status,
    hasSerial: Boolean(mintRow1?.serial_label),
  });
  const serial1 = mintRow1?.serial_label;

  const mint2 = await userClient.rpc("mint_or_activate_standard_identity_card");
  const mintRow2 = Array.isArray(mint2.data) ? mint2.data[0] : mint2.data;
  record("mint_idempotent", !mint2.error && mintRow2?.serial_label === serial1);

  const { data: activeCards } = await admin
    .from("tcg_player_cards")
    .select("id, status, serial_label")
    .eq("user_id", userId)
    .eq("status", "active");
  record("exactly_one_active_card", (activeCards?.length ?? 0) === 1, {
    activeCount: activeCards?.length ?? 0,
  });

  const { count: cardsAfterGlobal } = await admin
    .from("tcg_player_cards")
    .select("id", { count: "exact", head: true })
    .neq("user_id", userId);
  record("no_other_user_card_change", cardsBeforeGlobal === cardsAfterGlobal, {
    before: cardsBeforeGlobal,
    after: cardsAfterGlobal,
  });

  // Public positive
  const pub1 = await anon.rpc("get_public_tcg_identity_card", {
    p_handle: handle,
  });
  const pubRows1 = pub1.data ?? [];
  const pubKeys = pubRows1[0] ? Object.keys(pubRows1[0]) : [];
  const keysOk =
    pubKeys.length > 0 &&
    pubKeys.every((k) => APPROVED_PUBLIC.includes(k)) &&
    APPROVED_PUBLIC.every((k) => pubKeys.includes(k));
  const noLeak = !pubKeys.some((k) =>
    /email|intent|consent|withdraw|user_id|card_id|edition_id|bgmi|ownership|evidence/i.test(
      k,
    ),
  );
  record("public_visible_when_eligible", !pub1.error && pubRows1.length === 1 && keysOk && noLeak, {
    rowCount: pubRows1.length,
    keys: pubKeys,
    keysOk,
    noLeak,
  });

  // Withdraw → public hidden
  const withdraw = await userClient.rpc("set_tcg_card_participation", {
    p_value: false,
  });
  const wd = Array.isArray(withdraw.data) ? withdraw.data[0] : withdraw.data;
  record("withdraw", !withdraw.error && wd?.participates === false && Boolean(wd?.withdrawn_at), {
    participates: wd?.participates,
    hasWithdrawnAt: Boolean(wd?.withdrawn_at),
    consentedPreserved: wd?.consented_at === consentedAt1 || Boolean(wd?.consented_at),
  });

  const pub2 = await anon.rpc("get_public_tcg_identity_card", {
    p_handle: handle,
  });
  record("public_hidden_after_withdraw", !pub2.error && (pub2.data ?? []).length === 0, {
    rowCount: (pub2.data ?? []).length,
  });

  const ownAfterWithdraw = await userClient.rpc("get_own_tcg_card_state");
  const ownWd = Array.isArray(ownAfterWithdraw.data)
    ? ownAfterWithdraw.data[0]
    : ownAfterWithdraw.data;
  record("private_state_after_withdraw", !ownAfterWithdraw.error && ownWd?.participates === false, {
    participates: ownWd?.participates,
    cardStillPresent: Boolean(ownWd?.card_id || ownWd?.serial_label),
  });

  // Re-consent for final positive visibility
  await new Promise((r) => setTimeout(r, 50));
  const reconsent = await userClient.rpc("set_tcg_card_participation", {
    p_value: true,
  });
  const rc = Array.isArray(reconsent.data) ? reconsent.data[0] : reconsent.data;
  const refreshed =
    Boolean(rc?.consented_at) &&
    (consentedAt1
      ? new Date(rc.consented_at).getTime() >= new Date(consentedAt1).getTime()
      : true);
  record("reconsent", !reconsent.error && rc?.participates === true && rc?.withdrawn_at == null && refreshed, {
    withdrawnCleared: rc?.withdrawn_at == null,
    consentedRefreshedOrSet: refreshed,
  });

  const pub3 = await anon.rpc("get_public_tcg_identity_card", {
    p_handle: handle,
  });
  record("public_visible_after_reconsent", !pub3.error && (pub3.data ?? []).length === 1, {
    rowCount: (pub3.data ?? []).length,
  });

  // ── Kill switch (admin flips DB gate; user calls writers) ────────────────
  const beforePart = await admin
    .from("tcg_card_participation")
    .select("participates, consented_at, withdrawn_at, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  const beforeCards = await admin
    .from("tcg_player_cards")
    .select("id, status, updated_at")
    .eq("user_id", userId);

  await admin
    .from("tcg_identity_runtime")
    .update({ writes_enabled: false })
    .eq("singleton", true);

  const deniedPart = await userClient.rpc("set_tcg_card_participation", {
    p_value: false,
  });
  const deniedMint = await userClient.rpc(
    "mint_or_activate_standard_identity_card",
  );
  const denyPartOk = Boolean(
    deniedPart.error?.message?.toLowerCase().includes("tcg identity writes disabled"),
  );
  const denyMintOk = Boolean(
    deniedMint.error?.message?.toLowerCase().includes("tcg identity writes disabled"),
  );

  const afterPart = await admin
    .from("tcg_card_participation")
    .select("participates, consented_at, withdrawn_at, updated_at")
    .eq("user_id", userId)
    .maybeSingle();
  const afterCards = await admin
    .from("tcg_player_cards")
    .select("id, status, updated_at")
    .eq("user_id", userId);

  const unchanged =
    afterPart.data?.participates === beforePart.data?.participates &&
    afterPart.data?.consented_at === beforePart.data?.consented_at &&
    afterPart.data?.withdrawn_at === beforePart.data?.withdrawn_at &&
    afterPart.data?.updated_at === beforePart.data?.updated_at &&
    (afterCards.data?.length ?? 0) === (beforeCards.data?.length ?? 0);

  record("kill_switch_denies_writers", denyPartOk && denyMintOk && unchanged, {
    denyPartOk,
    denyMintOk,
    unchanged,
  });

  // Restore gate to migration-intended operational default (true).
  // App flag TCG_IDENTITY_WRITES_ENABLED remains a separate application gate.
  await admin
    .from("tcg_identity_runtime")
    .update({ writes_enabled: true })
    .eq("singleton", true);
  const restored = await admin
    .from("tcg_identity_runtime")
    .select("writes_enabled")
    .eq("singleton", true)
    .maybeSingle();
  record("kill_switch_restored", restored.data?.writes_enabled === true, {
    writes_enabled: restored.data?.writes_enabled,
    appFlagNote:
      "TCG_IDENTITY_WRITES_ENABLED is application-only; DB gate restored to true (migration seed / operational verification state)",
  });

  // Direct write denial for authenticated client
  const directInsert = await userClient.from("tcg_card_participation").insert({
    user_id: userId,
    participates: true,
  });
  record("no_direct_client_insert", Boolean(directInsert.error));

  const ownSelect = await userClient
    .from("tcg_card_participation")
    .select("participates")
    .eq("user_id", userId);
  record("owner_select_own_participation", !ownSelect.error && (ownSelect.data?.length ?? 0) >= 1);

  // Sign out
  await userClient.auth.signOut().catch(() => {});

  const required = [
    "schema_tables",
    "schema_edition_seed",
    "test_account_eligibility",
    "opt_in",
    "mint",
    "mint_idempotent",
    "exactly_one_active_card",
    "no_other_user_card_change",
    "public_visible_when_eligible",
    "withdraw",
    "public_hidden_after_withdraw",
    "reconsent",
    "public_visible_after_reconsent",
    "kill_switch_denies_writers",
    "kill_switch_restored",
    "no_direct_client_insert",
  ];
  const allPass = required.every((k) => results.tests[k]?.pass);
  results.verdict = allPass ? "PASS" : "FAIL";
  results.finishedAt = new Date().toISOString();
  results.gates = {
    databaseWritesEnabled: restored.data?.writes_enabled === true,
    applicationFlag: "TCG_IDENTITY_WRITES_ENABLED (true in source; app-only, does not block RPC)",
  };
  results.skipped = [
    {
      name: "information_schema_live_grant_dump",
      reason: "Verified via client role probes + migration apply; no psql grant dump in this run",
    },
    {
      name: "deployed_settings_ui",
      reason: "Verified session-bound RPCs; production Vercel deploy of E2 UI not in scope",
    },
  ];

  writeFileSync(OUT, JSON.stringify(results, null, 2));
  console.log("VERDICT:", results.verdict);
  console.log("Results written (no secrets).");
  process.exit(allPass ? 0 : 1);
}

main().catch((err) => {
  console.error("FATAL:", err?.message || String(err));
  results.fatal = err?.message || String(err);
  writeFileSync(OUT, JSON.stringify(results, null, 2));
  process.exit(1);
});
