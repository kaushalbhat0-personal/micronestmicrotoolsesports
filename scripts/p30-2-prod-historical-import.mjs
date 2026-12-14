/**
 * P30.2 production historical CSV import (Super Admin session).
 * Never prints secrets, emails, passwords, JWTs, or signed URLs.
 *
 * Usage: node scripts/p30-2-prod-historical-import.mjs
 */
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(
  ROOT,
  "docs/product-development/P30-tcg/.p30-2-prod-import-results.json",
);
const CSV_PATH = join(
  ROOT,
  "docs/product-development/P30-tcg/datasets/indian_pubg_bgmi_legends_2018_2026.csv",
);
const EXPECTED_CSV_SHA =
  "0A944840062AAE7A685B7548F972187FDDEB094AC83858180D7198E5CD5FAA9E";
const PROJECT_REF = "knniommcyyhbyiwljisk";
const FILENAME = "indian_pubg_bgmi_legends_2018_2026.csv";
const PROVENANCE =
  "Dataset-level provenance: combined career aggregates are standardized Tier-1/A-Tier and major-finals estimates derived from Liquipedia and eSportStats tournament records. This is not independent per-player verification.";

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
const EMAIL = env.P28_SUPERADMIN_EMAIL || "";
const PASSWORD = env.P28_SUPERADMIN_PASSWORD || "";

const results = {
  projectRef: PROJECT_REF,
  startedAt: new Date().toISOString(),
  tests: {},
  verdict: "FAIL",
};

function record(name, pass, detail = {}) {
  results.tests[name] = { pass, ...detail };
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}`);
}

function parseCsv(content) {
  const lines = content.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.length);
  const headers = splitCsvLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    if (cols.every((c) => !c.trim())) continue;
    const row = {};
    headers.forEach((h, idx) => {
      row[h.trim()] = (cols[idx] ?? "").trim();
    });
    rows.push(row);
  }
  return { headers, rows };
}

function splitCsvLine(line) {
  const out = [];
  let cur = "";
  let inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQ && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQ = !inQ;
      }
      continue;
    }
    if (ch === "," && !inQ) {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}

async function main() {
  if (!URL.includes(PROJECT_REF)) {
    record("project_url", false, { note: "URL does not contain expected project ref" });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  record("project_url", true);

  if (!EMAIL || !PASSWORD || !ANON) {
    record("superadmin_credentials", false, { note: "Missing P28_SUPERADMIN_* or anon key" });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  record("superadmin_credentials", true, { source: ".env.local P28_SUPERADMIN_*" });

  const csv = readFileSync(CSV_PATH, "utf8");
  const sha = createHash("sha256").update(csv, "utf8").digest("hex").toUpperCase();
  results.csvSha256 = sha;
  if (sha !== EXPECTED_CSV_SHA) {
    record("csv_checksum", false, { expected: EXPECTED_CSV_SHA, actual: sha });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  record("csv_checksum", true);

  const { headers, rows } = parseCsv(csv);
  results.dataRowCount = rows.length;
  record("row_count_65", rows.length === 65, { count: rows.length });

  const client = createClient(URL, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const signIn = await client.auth.signInWithPassword({
    email: EMAIL,
    password: PASSWORD,
  });
  if (signIn.error || !signIn.data.session) {
    record("superadmin_signin", false, { note: "sign-in failed" });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  record("superadmin_signin", true);

  const { data: isAdmin, error: adminErr } = await client.rpc("is_super_admin");
  if (adminErr || isAdmin !== true) {
    record("is_super_admin", false);
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  record("is_super_admin", true);

  const payload = {
    p_source_filename: FILENAME,
    p_source_sha256: sha,
    p_dataset_provenance: PROVENANCE,
    p_rows: rows,
    p_dry_run: true,
    p_force_new_version: false,
  };

  const dry = await client.rpc("admin_apply_historical_csv_import", payload);
  if (dry.error) {
    record("dry_run", false, { note: "rpc error (message redacted)" });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  const dryRow = Array.isArray(dry.data) ? dry.data[0] : dry.data;
  record("dry_run", true, {
    createdPlayers: dryRow?.created_players,
    claimsWritten: dryRow?.claims_written,
    dryRun: dryRow?.dry_run,
  });

  const apply = await client.rpc("admin_apply_historical_csv_import", {
    ...payload,
    p_dry_run: false,
  });
  if (apply.error) {
    record("apply", false, { note: "rpc error (message redacted)" });
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  const applyRow = Array.isArray(apply.data) ? apply.data[0] : apply.data;
  results.apply = {
    status: applyRow?.status,
    createdPlayers: Number(applyRow?.created_players ?? 0),
    reusedPlayers: Number(applyRow?.reused_players ?? 0),
    duplicateWarnings: Number(applyRow?.duplicate_warnings ?? 0),
    claimsWritten: Number(applyRow?.claims_written ?? 0),
    statsWritten: Number(applyRow?.stats_written ?? 0),
    rawRowsWritten: Number(applyRow?.raw_rows_written ?? 0),
    skippedExistingBatch: Boolean(applyRow?.skipped_existing_batch),
    dryRun: Boolean(applyRow?.dry_run),
  };
  record("apply", true, results.apply);

  // Idempotent re-apply
  const again = await client.rpc("admin_apply_historical_csv_import", {
    ...payload,
    p_dry_run: false,
  });
  const againRow = Array.isArray(again.data) ? again.data[0] : again.data;
  record("idempotent_reapply", Boolean(againRow?.skipped_existing_batch), {
    skippedExistingBatch: Boolean(againRow?.skipped_existing_batch),
    createdPlayers: Number(againRow?.created_players ?? -1),
  });

  // Count verification via SQL through db query CLI (no secrets)
  const sql = `
select
  (select count(*)::int from public.historical_players) as players,
  (select count(*)::int from public.historical_players where status = 'draft') as drafts,
  (select count(*)::int from public.historical_players where status = 'published') as published,
  (select count(*)::int from public.historical_player_achievement_claims) as claims,
  (select count(*)::int from public.historical_player_achievement_claims where verification_state = 'imported_unverified') as claims_unverified,
  (select count(*)::int from public.historical_player_achievement_claims where verification_state = 'verified') as claims_verified,
  (select count(*)::int from public.likeness_permissions where status = 'approved') as likeness_approved,
  (select count(*)::int from public.collectible_subjects where kind = 'historical') as subjects,
  (select count(*)::int from public.historical_players where lower(display_name) in ('gill','gill')) as gill_name_probe,
  (select count(*)::int from public.historical_players where normalized_display_name in (
     lower(trim(regexp_replace('Gill','\\\\s+',' ','g'))),
     lower(trim(regexp_replace('GiLL','\\\\s+',' ','g')))
  )) as gill_norm_count;
`;
  writeFileSync(join(ROOT, "tmp-p30-2-import-counts.sql"), sql);
  const q = spawnSync(
    "npx",
    ["supabase", "db", "query", "--linked", "-f", "tmp-p30-2-import-counts.sql", "--output", "json"],
    { cwd: ROOT, encoding: "utf8", shell: true },
  );
  let counts = null;
  try {
    const parsed = JSON.parse(q.stdout.includes("{") ? q.stdout.slice(q.stdout.indexOf("{")) : "{}");
    counts = parsed.rows?.[0] ?? null;
  } catch {
    /* fall through */
  }
  results.counts = counts;
  record(
    "counts_players_65",
    counts?.players === 65 && counts?.drafts === 65 && counts?.published === 0,
    counts || { note: "count query parse failed" },
  );
  record(
    "counts_claims_195_unverified",
    counts?.claims === 195 &&
      counts?.claims_unverified === 195 &&
      counts?.claims_verified === 0,
    counts || {},
  );
  record("no_likeness_auto_approved", counts?.likeness_approved === 0, counts || {});
  record("subjects_65", counts?.subjects === 65, counts || {});

  // Gill / GiLL retention via display_name exact
  const gillSql = `
select display_name, normalized_display_name, status
from public.historical_players
where display_name in ('Gill','GiLL')
   or normalized_display_name in ('gill')
order by display_name;
`;
  writeFileSync(join(ROOT, "tmp-p30-2-gill.sql"), gillSql);
  const gillQ = spawnSync(
    "npx",
    ["supabase", "db", "query", "--linked", "-f", "tmp-p30-2-gill.sql", "--output", "json"],
    { cwd: ROOT, encoding: "utf8", shell: true },
  );
  let gillRows = [];
  try {
    const parsed = JSON.parse(
      gillQ.stdout.includes("{") ? gillQ.stdout.slice(gillQ.stdout.indexOf("{")) : "{}",
    );
    gillRows = parsed.rows ?? [];
  } catch {
    gillRows = [];
  }
  results.gillRows = gillRows.map((r) => ({
    displayName: r.display_name,
    status: r.status,
  }));
  record(
    "gill_gill_both_retained",
    gillRows.length >= 2 &&
      gillRows.every((r) => r.status === "draft") &&
      new Set(gillRows.map((r) => r.display_name)).size >= 2,
    { count: gillRows.length, names: gillRows.map((r) => r.display_name) },
  );

  const failed = Object.values(results.tests).some((t) => !t.pass);
  results.verdict = failed ? "FAIL" : "PASS";
  results.finishedAt = new Date().toISOString();
  writeFileSync(OUT, JSON.stringify(results, null, 2));
  console.log(`VERDICT ${results.verdict}`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error("FATAL", err instanceof Error ? err.message : "unknown");
  results.fatal = true;
  writeFileSync(OUT, JSON.stringify(results, null, 2));
  process.exit(1);
});
