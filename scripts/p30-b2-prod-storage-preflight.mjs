/**
 * P30.2-B2 Phase 0 — Read-only production Storage/collectibles preflight.
 * Never prints secrets, JWTs, signed URLs, service keys, or full object paths with PII.
 *
 * Usage: node scripts/p30-b2-prod-storage-preflight.mjs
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
  "docs/product-development/P30-tcg/.b2-prod-storage-preflight.json",
);
const PROJECT_REF = "knniommcyyhbyiwljisk";
const EXPECTED_HEAD = "20261214000003";
const EXPECTED = {
  e2: "A4B685177B19DE52E5803E7570D7DFCF4C6746BB5F003F19CB1F9A9242AEB80A",
  b: "646B03E58F7CBADC4EAF774D5A6D95046EFB87CBF4BE8C35CE2696CCDFF8585E",
  b1: "AADA2B1AFE0390FCB465614320CFBF724B7213DEC1BFD0A0006F6673AB6A38B7",
  csv: "0A944840062AAE7A685B7548F972187FDDEB094AC83858180D7198E5CD5FAA9E",
};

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

function shaFile(rel) {
  return createHash("sha256")
    .update(readFileSync(join(ROOT, rel)))
    .digest("hex")
    .toUpperCase();
}

function record(results, name, pass, detail = {}) {
  results.checks[name] = { pass, ...detail };
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}`);
}

async function main() {
  const env = {
    ...loadEnvFile(join(ROOT, ".env")),
    ...loadEnvFile(join(ROOT, ".env.local")),
  };
  const URL = env.NEXT_PUBLIC_SUPABASE_URL || "";
  const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY || "";
  const ANON = env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

  const results = {
    phase: "0-preflight-readonly",
    projectRefExpected: PROJECT_REF,
    expectedMigrationHead: EXPECTED_HEAD,
    startedAt: new Date().toISOString(),
    mutationsPerformed: false,
    checks: {},
    storage: {},
    collectibles: {},
    proposedTestPrefix: null,
    stop: false,
    stopReasons: [],
    proposedMatrix: null,
  };

  const localSha = {
    e2: shaFile("supabase/migrations/20261214000003_p30_1_e2_tcg_identity_registry.sql"),
    b: shaFile("supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql"),
    b1: shaFile("supabase/migrations/20261215000002_p30_2_b1_reads_and_historical_import.sql"),
    csv: shaFile(
      "docs/product-development/P30-tcg/datasets/indian_pubg_bgmi_legends_2018_2026.csv",
    ),
  };
  results.localChecksums = localSha;
  const checksumOk = Object.keys(EXPECTED).every((k) => localSha[k] === EXPECTED[k]);
  record(results, "local_checksums", checksumOk);
  if (!checksumOk) {
    results.stop = true;
    results.stopReasons.push("Local migration/CSV checksum mismatch");
  }

  const urlOk = URL.includes(PROJECT_REF);
  record(results, "project_ref", urlOk, {
    urlContainsExpectedRef: urlOk,
  });
  if (!urlOk) {
    results.stop = true;
    results.stopReasons.push("Supabase URL does not match knniommcyyhbyiwljisk");
  }

  if (!SERVICE || !ANON) {
    record(results, "credentials_present", false);
    results.stop = true;
    results.stopReasons.push("Missing anon/service credentials in local env");
    writeFileSync(OUT, JSON.stringify(results, null, 2));
    process.exit(2);
  }
  record(results, "credentials_present", true, { note: "keys loaded; values not logged" });

  const admin = createClient(URL, SERVICE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Migration head is resolved via DATABASE_URL SQL below when available.
  let migrationVersions = [];
  results.migration = {
    latestObserved: null,
    versionsSampleCount: 0,
    containsExpectedE2Head: false,
    containsBDraft: false,
    containsB1Draft: false,
  };

  // Storage buckets
  const { data: buckets, error: bucketErr } = await admin.storage.listBuckets();
  if (bucketErr) {
    record(results, "list_buckets", false, { note: "listBuckets failed" });
    results.stop = true;
    results.stopReasons.push("Cannot list storage buckets");
  } else {
    const pv = (buckets || []).find((b) => b.id === "private-verification" || b.name === "private-verification");
    results.storage.buckets = (buckets || []).map((b) => ({
      id: b.id,
      public: b.public,
      fileSizeLimit: b.file_size_limit ?? null,
      allowedMimeTypes: b.allowed_mime_types ?? null,
    }));
    record(results, "private_verification_bucket", Boolean(pv), {
      public: pv?.public ?? null,
      note: pv
        ? pv.public === false
          ? "private-verification exists and is not public"
          : "WARNING: private-verification is public"
        : "missing",
    });
    if (!pv) {
      results.stop = true;
      results.stopReasons.push("private-verification bucket missing");
    } else if (pv.public === true) {
      results.stop = true;
      results.stopReasons.push("private-verification bucket is public");
    }
  }

  const policySql = `
    select policyname, cmd, roles::text as roles
    from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and (
        policyname ilike '%private-verification%'
        or policyname ilike '%collectibles%'
      )
    order by policyname;
  `;
  let policies = [];

  const dbUrl = env.DATABASE_URL || env.SUPABASE_DB_URL || "";
  if (dbUrl && !dbUrl.includes("[YOUR-") && dbUrl.includes("postgres")) {
    const pg = require("pg");
    const pool = new pg.Pool({
      connectionString: dbUrl,
      max: 1,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 15000,
    });
    try {
      const client = await pool.connect();
      try {
        const pol = await client.query(policySql);
        policies = pol.rows.map((r) => ({
          name: r.policyname,
          cmd: r.cmd,
          roles: r.roles,
        }));
        const migHead = await client.query(`
          select version from supabase_migrations.schema_migrations
          order by version desc limit 20
        `);
        migrationVersions = migHead.rows.map((r) => r.version);
        results.migration.latestObserved = migrationVersions[0] || null;
        results.migration.versionsSampleCount = migrationVersions.length;
        results.migration.containsExpectedE2Head = migrationVersions.some((v) =>
          String(v).startsWith(EXPECTED_HEAD),
        );
        results.migration.containsBDraft = migrationVersions.some((v) =>
          String(v).startsWith("20261215000001"),
        );
        results.migration.containsB1Draft = migrationVersions.some((v) =>
          String(v).startsWith("20261215000002"),
        );

        const headOk =
          results.migration.containsExpectedE2Head &&
          !results.migration.containsBDraft &&
          !results.migration.containsB1Draft;
        record(results, "migration_head_expectation", headOk, {
          latestObserved: results.migration.latestObserved,
          note: headOk
            ? "E2 present; B/B1 not applied (matches draft-only expectation)"
            : "Unexpected migration set vs expected E2-only production head",
        });
        if (!results.migration.containsExpectedE2Head) {
          results.stop = true;
          results.stopReasons.push(
            "Expected E2 migration 20261214000003 not found on remote",
          );
        }
        if (results.migration.containsBDraft || results.migration.containsB1Draft) {
          results.stop = true;
          results.stopReasons.push(
            "B and/or B1 appear applied on production (unexpected vs draft-only stance)",
          );
        }

        const tables = await client.query(`
          select c.relname, c.relrowsecurity as rls
          from pg_class c
          join pg_namespace n on n.oid = c.relnamespace
          where n.nspname = 'public' and c.relkind = 'r'
            and c.relname in (
              'historical_players','collectible_subjects','likeness_permissions',
              'collectible_permission_evidence','collectibles_runtime',
              'collectible_import_batches','historical_player_achievement_claims',
              'historical_player_stat_snapshots','collectible_import_raw_rows'
            )
          order by 1
        `);
        results.collectibles.tables = tables.rows;

        let tcgWrites = null;
        let collectiblesWrites = null;
        try {
          const tcg = await client.query(
            `select writes_enabled from public.tcg_identity_runtime where singleton = true`,
          );
          tcgWrites = tcg.rows[0]?.writes_enabled ?? null;
        } catch {
          /* table may not exist */
        }
        try {
          const col = await client.query(
            `select curated_writes_enabled from public.collectibles_runtime where singleton = true`,
          );
          collectiblesWrites = col.rows[0]?.curated_writes_enabled ?? null;
        } catch {
          /* expected if B not applied */
        }
        results.runtime = {
          tcg_identity_writes_enabled: tcgWrites,
          collectibles_curated_writes_enabled: collectiblesWrites,
        };

        if (tables.rows.some((t) => t.relname === "historical_players")) {
          const hp = await client.query(`
            select
              count(*)::int as total,
              count(*) filter (where status = 'published')::int as published,
              count(*) filter (where status = 'draft')::int as drafts,
              count(*) filter (where source_player_id is not null)::int as sourced
            from public.historical_players
          `);
          const claims = await client.query(`
            select
              count(*)::int as total,
              count(*) filter (where verification_state = 'imported_unverified')::int as unverified,
              count(*) filter (where verification_state = 'verified')::int as verified
            from public.historical_player_achievement_claims
          `);
          const perms = await client.query(`
            select
              count(*)::int as total,
              count(*) filter (where status = 'approved')::int as approved
            from public.likeness_permissions
          `);
          results.collectibles.dataset = {
            historicalPlayers: hp.rows[0],
            achievementClaims: claims.rows[0],
            likenessPermissions: perms.rows[0],
          };
        }

        const rpcs = await client.query(`
          select p.proname,
                 has_function_privilege('anon', p.oid, 'EXECUTE') as anon_exec,
                 has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_exec
          from pg_proc p
          join pg_namespace n on n.oid = p.pronamespace
          where n.nspname = 'public'
            and p.proname in (
              'admin_create_historical_player',
              'admin_list_historical_players',
              'admin_apply_historical_csv_import',
              'admin_register_permission_evidence',
              'collectibles_assert_curated_writer',
              'collectibles_assert_curated_reader'
            )
          order by 1
        `);
        results.collectibles.rpcs = rpcs.rows;

        record(results, "sql_introspection", true);
      } finally {
        client.release();
      }
    } catch (e) {
      record(results, "sql_introspection", false, {
        note: "DATABASE_URL query failed; limited to Storage REST bucket list",
        errorName: e?.name || "Error",
      });
      results.stop = true;
      results.stopReasons.push("SQL introspection failed — cannot confirm migration/policy state");
    } finally {
      await pool.end().catch(() => {});
    }
  } else {
    record(results, "sql_introspection", false, {
      note: "No DATABASE_URL in env; bucket list only via Storage API",
    });
    results.stop = true;
    results.stopReasons.push(
      "DATABASE_URL unavailable — cannot confirm remote migration head or Storage policies",
    );
  }

  results.storage.policiesObserved = policies;
  const collectiblesPolicies = policies.filter((p) =>
    /collectibles/i.test(p.name),
  );
  const foundationPolicies = policies.filter((p) =>
    /private-verification/i.test(p.name),
  );
  results.storage.collectiblesPolicyCount = collectiblesPolicies.length;
  results.storage.privateVerificationPolicyCount = foundationPolicies.length;

  // Derive expected matrix from actual production state
  const collectiblesTablesPresent = (results.collectibles.tables || []).length > 0;
  const collectiblesStoragePoliciesPresent = collectiblesPolicies.length > 0;

  results.proposedTestPrefix = `collectibles/_b2_http_probe_${Date.now().toString(36)}/`;
  results.policyBasis = {
    collectiblesTablesPresent,
    collectiblesStoragePoliciesPresent,
    foundationPrivateVerificationPolicies: foundationPolicies.map((p) => p.name),
    collectiblesStoragePolicies: collectiblesPolicies.map((p) => p.name),
    sourceOfTruth: collectiblesStoragePoliciesPresent
      ? "production pg_policies (collectibles admin policies)"
      : "production foundation private-verification owner policies only; B collectibles policies NOT applied",
  };

  // Expected outcomes from ACTUAL policies (static knowledge of foundation if SQL missed)
  // Foundation (20261110000002): owner insert/read/delete on own folder — NOT Super Admin collectibles.
  // B migration adds Super Admin collectibles/* policies — only if applied.

  results.proposedMatrix = {
    bucket: "private-verification",
    objectPrefix: results.proposedTestPrefix,
    note: "Expected outcomes derived from observed production policy set; Super Admin is NOT assumed to have Storage privileges unless collectibles admin policies exist.",
    rows: [
      {
        operation: "upload",
        anonymous: "DENIED",
        nonAdmin: collectiblesStoragePoliciesPresent
          ? "DENIED (not super admin; not owner path)"
          : "DENIED unless object path is under caller's auth.uid() owner folder",
        superAdmin: collectiblesStoragePoliciesPresent
          ? "ALLOWED for collectibles/* per admin insert policy"
          : "DENIED for collectibles/* (no admin collectibles policy on production)",
        authorizedUploader: "ALLOWED only for owner-folder paths under foundation owner insert policy",
      },
      {
        operation: "download",
        anonymous: "DENIED",
        nonAdmin: "DENIED for foreign/collectibles paths",
        superAdmin: collectiblesStoragePoliciesPresent
          ? "ALLOWED for collectibles/*"
          : "DENIED for collectibles/* without admin policy",
        authorizedUploader: "ALLOWED for own owner-folder objects only",
      },
      {
        operation: "signed_url_create",
        anonymous: "DENIED",
        nonAdmin: "DENIED unless SELECT policy allows the object",
        superAdmin: collectiblesStoragePoliciesPresent
          ? "ALLOWED for collectibles/* if SELECT policy holds"
          : "DENIED for collectibles/* without admin SELECT policy",
        authorizedUploader: "ALLOWED for own readable objects",
      },
      {
        operation: "delete",
        anonymous: "DENIED",
        nonAdmin: "DENIED",
        superAdmin: collectiblesStoragePoliciesPresent
          ? "ALLOWED for collectibles/*"
          : "DENIED for collectibles/*",
        authorizedUploader: "ALLOWED for own pending objects under foundation delete policy only",
      },
    ],
    cannotSafelyTestWithoutApproval: [
      "Any Storage upload/download/delete/signed-URL against production",
      "Creating real Super Admin / non-admin sessions that mutate Storage",
    ],
    blockedIfBNotApplied: [
      "Super Admin collectibles/* grant matrix cannot pass until B migration Storage policies exist on production",
      "Evidence metadata table collectible_permission_evidence may be absent",
    ],
  };

  // Dataset checks when available
  if (results.collectibles.dataset) {
    const d = results.collectibles.dataset;
    const datasetOk =
      d.historicalPlayers.published === 0 &&
      d.achievementClaims.verified === 0 &&
      d.likenessPermissions.approved === 0;
    record(results, "dataset_no_unintended_publish_or_approvals", datasetOk, {
      published: d.historicalPlayers.published,
      verifiedClaims: d.achievementClaims.verified,
      approvedPermissions: d.likenessPermissions.approved,
      drafts: d.historicalPlayers.drafts,
      unverifiedClaims: d.achievementClaims.unverified,
    });
  } else {
    record(results, "dataset_no_unintended_publish_or_approvals", true, {
      note: "Collectibles tables absent on production — no imported historical dataset present (expected if B/B1 not applied)",
    });
  }

  if (results.runtime) {
    record(results, "runtime_kill_switches_readable", true, results.runtime);
  }

  results.finishedAt = new Date().toISOString();
  results.verdict = results.stop ? "STOP" : "READY_FOR_APPROVAL";
  writeFileSync(OUT, JSON.stringify(results, null, 2));
  console.log(`\nVerdict: ${results.verdict}`);
  if (results.stopReasons.length) {
    console.log("Stop reasons:");
    for (const r of results.stopReasons) console.log(` - ${r}`);
  }
  console.log(`Wrote ${OUT}`);
  process.exit(results.stop ? 2 : 0);
}

main().catch((e) => {
  console.error(e?.name || "Error", e?.message ? String(e.message).slice(0, 200) : "");
  process.exit(1);
});
