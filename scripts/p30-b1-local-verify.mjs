/**
 * P30.2-B1 — Isolated PostgreSQL security + import verification (embedded-postgres).
 *
 * Distinguishes PostgreSQL integration (auth.uid JWT stubs + SET ROLE) from full
 * Supabase HTTP (GoTrue/PostgREST/Storage API). Storage object ACL is verified at
 * policy-definition level when storage schema is stubbed; full Storage HTTP is N/A.
 *
 * Never connects to production. No remote migration apply.
 *
 * Usage: node scripts/p30-b1-local-verify.mjs
 */
import { createHash, randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { Pool } from "pg";

const require = createRequire(import.meta.url);
const EmbeddedPostgres = require("embedded-postgres").default;

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const E2_PATH = join(ROOT, "supabase/migrations/20261214000003_p30_1_e2_tcg_identity_registry.sql");
const B_PATH = join(ROOT, "supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql");
const B1_PATH = join(ROOT, "supabase/migrations/20261215000002_p30_2_b1_reads_and_historical_import.sql");
const CSV_PATH = join(
  ROOT,
  "docs/product-development/P30-tcg/datasets/indian_pubg_bgmi_legends_2018_2026.csv",
);
const REPORT_JSON = join(ROOT, "docs/product-development/P30-tcg/.b1-local-verify-results.json");
const PORT = 54342;

const results = {
  startedAt: new Date().toISOString(),
  environment: "embedded-postgres-isolated",
  note: "PostgreSQL integration with auth.uid() stubs — not full Supabase HTTP",
  productionTouched: false,
  checksums: {},
  postgresVersion: null,
  tests: {},
  import: {},
  verdict: "FAIL",
};

function sha(buf) {
  return createHash("sha256").update(buf).digest("hex").toUpperCase();
}

function record(name, pass, detail = {}) {
  results.tests[name] = { pass, ...detail };
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}`);
  if (detail.note) console.log(`      ${detail.note}`);
}

function parseCsv(content) {
  const lines = content.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").split("\n").filter((l) => l.trim());
  // Quoted-field aware CSV split
  function splitLine(line) {
    const out = [];
    let cur = "";
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') q = false;
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") {
        out.push(cur);
        cur = "";
      } else cur += ch;
    }
    out.push(cur);
    return out;
  }
  const hdr = splitLine(lines[0]);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const obj = {};
    for (let c = 0; c < hdr.length; c++) obj[hdr[c]] = (cols[c] ?? "").trim();
    rows.push(obj);
  }
  return rows;
}

const BOOTSTRAP_SQL = `
create extension if not exists pgcrypto;

do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role bypassrls nologin; end if;
end $$;

grant anon to current_user;
grant authenticated to current_user;
grant service_role to current_user;

create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text);

create or replace function auth.uid()
returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

create or replace function public.handle_updated_at()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

grant usage on schema public to anon, authenticated, service_role;
grant usage on schema auth to anon, authenticated, service_role;

create table public.app_users (
  id uuid primary key,
  status text not null default 'active' check (status in ('active', 'suspended')),
  suspended_at timestamptz null,
  suspension_reason text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_admins (
  user_id uuid primary key references public.app_users (id) on delete cascade,
  granted_by uuid null references public.app_users (id) on delete set null,
  granted_at timestamptz not null default now(),
  reason text null
);

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.platform_admins as pa
    join public.app_users as au on au.id = pa.user_id
    where pa.user_id = auth.uid() and au.status = 'active'
  );
$$;
revoke all on function public.is_super_admin() from public;
grant execute on function public.is_super_admin() to authenticated;

create table public.player_profiles (
  user_id uuid primary key references public.app_users (id) on delete cascade,
  handle text not null check (handle ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_path text null,
  bio text null,
  country_code char(2) null,
  is_discoverable boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index player_profiles_handle_lower_uniq on public.player_profiles (lower(handle));

create table public.games (
  key text primary key,
  name text not null,
  short_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
insert into public.games (key, name, short_name, is_active)
values ('bgmi', 'Battlegrounds Mobile India', 'BGMI', true);

create table public.player_game_profiles (
  id uuid primary key default gen_random_uuid(),
  player_user_id uuid not null references public.player_profiles (user_id) on delete cascade,
  game_key text not null references public.games (key),
  ign text not null,
  primary_role text null,
  play_modes text[] not null default '{}',
  region_code text null,
  availability text[] not null default '{}',
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (player_user_id, game_key)
);

create or replace function public.player_profile_is_complete(p_user_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.player_profiles as pp
    where pp.user_id = p_user_id
      and length(btrim(pp.handle)) > 0
      and length(btrim(pp.display_name)) > 0
      and ((pp.avatar_path is not null and length(pp.avatar_path) > 0)
        or (pp.bio is not null and length(btrim(pp.bio)) > 0))
      and exists (select 1 from public.player_game_profiles as pgp where pgp.player_user_id = pp.user_id)
  );
$$;

-- Minimal storage stub for B migration storage policies
create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text not null);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references storage.buckets(id),
  name text not null,
  owner uuid null,
  created_at timestamptz default now()
);
create or replace function storage.foldername(name text)
returns text[] language sql immutable as $$
  select string_to_array(name, '/');
$$;
insert into storage.buckets (id, name) values ('private-verification', 'private-verification')
on conflict do nothing;
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated, service_role;

alter table public.app_users enable row level security;
alter table public.player_profiles enable row level security;
alter table public.player_game_profiles enable row level security;
alter table public.games enable row level security;
alter table public.platform_admins enable row level security;

grant select, insert, update, delete on all tables in schema public to service_role;
grant select, insert, update, delete on all tables in schema storage to service_role;
`;

async function asRole(pool, { userId = null, role }, fn) {
  const client = await pool.connect();
  try {
    await client.query("begin");
    if (userId) {
      await client.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
    } else {
      await client.query("select set_config('request.jwt.claim.sub', '', true)");
    }
    await client.query(`set local role ${role}`);
    const out = await fn(client);
    await client.query("commit");
    return out;
  } catch (err) {
    try {
      await client.query("rollback");
    } catch {
      /* ignore */
    }
    throw err;
  } finally {
    client.release();
  }
}

async function seedUser(pool, { handle, admin = false }) {
  const id = randomUUID();
  await pool.query(`insert into auth.users (id, email) values ($1, $2)`, [
    id,
    `${handle}@example.com`,
  ]);
  await pool.query(`insert into public.app_users (id, status) values ($1, 'active')`, [id]);
  await pool.query(
    `insert into public.player_profiles (user_id, handle, display_name, bio, is_discoverable)
     values ($1, $2, $3, 'bio', true)`,
    [id, handle, `Player ${handle}`],
  );
  await pool.query(
    `insert into public.player_game_profiles
      (player_user_id, game_key, ign, primary_role, play_modes, region_code, availability, is_visible)
     values ($1, 'bgmi', $2, 'IGL', array['squad'], 'india', array['weekend'], true)`,
    [id, `IGN_${handle}`],
  );
  if (admin) {
    await pool.query(
      `insert into public.platform_admins (user_id, reason) values ($1, 'b1 local verify')`,
      [id],
    );
  }
  return id;
}

async function main() {
  const e2 = readFileSync(E2_PATH);
  const b = readFileSync(B_PATH);
  const b1 = readFileSync(B1_PATH);
  const csv = readFileSync(CSV_PATH, "utf8");
  results.checksums = {
    e2: sha(e2),
    b: sha(b),
    b1: sha(b1),
    csv: sha(csv),
  };

  const dataDir = mkdtempSync(join(tmpdir(), "p30-b1-pg-"));
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: "postgres",
    password: "postgres",
    port: PORT,
    persistent: false,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
  });

  let pool;
  try {
    await pg.initialise();
    await pg.start();
    await pg.createDatabase("collectibles_b1_local");
    pool = new Pool({
      host: "127.0.0.1",
      port: PORT,
      user: "postgres",
      password: "postgres",
      database: "collectibles_b1_local",
      max: 12,
    });

    results.postgresVersion = (await pool.query("select version() as v")).rows[0].v;

    await pool.query(BOOTSTRAP_SQL);
    await pool.query(e2.toString("utf8"));
    await pool.query(b.toString("utf8"));
    await pool.query(b1.toString("utf8"));

    // Tables + RLS
    const tables = await pool.query(`
      select c.relname, c.relrowsecurity as rls
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname='public' and c.relkind='r'
        and c.relname in (
          'collectibles_runtime','historical_players','collectible_subjects',
          'likeness_permissions','collectible_permission_evidence',
          'collectible_subject_card_links','collectible_duplicate_reviews',
          'collectible_curation_audit','collectible_import_batches',
          'collectible_import_raw_rows','historical_player_stat_snapshots',
          'historical_player_achievement_claims','tcg_player_cards','tcg_editions'
        )`);
    record(
      "migration_tables_rls",
      tables.rows.length === 14 && tables.rows.every((r) => r.rls === true),
      { tables: tables.rows },
    );

    // XOR constraint
    const xor = await pool.query(`
      select conname from pg_constraint
      where conname = 'collectible_subjects_xor_check'`);
    record("xor_constraint_present", xor.rows.length === 1);

    // DEFINER + empty search_path
    const fns = await pool.query(`
      select p.proname, p.prosecdef,
             coalesce((select option_value from unnest(p.proconfig) cfg(option_value)
               where option_value like 'search_path=%' limit 1), '') as sp
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname='public' and p.proname in (
        'collectibles_assert_curated_writer','collectibles_assert_curated_reader',
        'admin_list_historical_players','admin_create_historical_player',
        'admin_apply_historical_csv_import'
      )`);
    const emptySp = fns.rows.every(
      (r) =>
        r.prosecdef === true &&
        (r.sp === "search_path=" || r.sp === 'search_path=""' || r.sp === "search_path=''"),
    );
    record("definer_empty_search_path", emptySp && fns.rows.length === 5, {
      fns: fns.rows,
    });

    const adminId = await seedUser(pool, { handle: `adm${Date.now().toString(36).slice(-5)}`, admin: true });
    const userId = await seedUser(pool, { handle: `usr${Date.now().toString(36).slice(-5)}` });

    // Anon cannot create historical
    let anonDenied = false;
    try {
      await asRole(pool, { role: "anon" }, async (c) => {
        await c.query(
          `select * from public.admin_create_historical_player('Test','test-player',null,null,'{}',null)`,
        );
      });
    } catch {
      anonDenied = true;
    }
    record("anon_write_denied", anonDenied);

    // Non-admin cannot create
    let userDenied = false;
    try {
      await asRole(pool, { userId, role: "authenticated" }, async (c) => {
        await c.query(
          `select * from public.admin_create_historical_player('Test','test-player2',null,null,'{}',null)`,
        );
      });
    } catch {
      userDenied = true;
    }
    record("non_admin_write_denied", userDenied);

    // Non-admin cannot list
    let userListDenied = false;
    try {
      await asRole(pool, { userId, role: "authenticated" }, async (c) => {
        await c.query(`select * from public.admin_list_historical_players(null, 10, 0)`);
      });
    } catch {
      userListDenied = true;
    }
    record("non_admin_list_denied", userListDenied);

    // Anon cannot list
    let anonListDenied = false;
    try {
      await asRole(pool, { role: "anon" }, async (c) => {
        await c.query(`select * from public.admin_list_historical_players(null, 10, 0)`);
      });
    } catch {
      anonListDenied = true;
    }
    record("anon_list_denied", anonListDenied);

    // Super Admin can create draft
    const created = await asRole(pool, { userId: adminId, role: "authenticated" }, async (c) => {
      const r = await c.query(
        `select * from public.admin_create_historical_player($1,$2,$3,$4,$5,null)`,
        ["MortaL Local", "mortal-local", "bio", "bgmi", []],
      );
      return r.rows[0];
    });
    record("super_admin_create_draft", created?.status === "draft" && Boolean(created.subject_id), {
      created,
    });

    // Private notes/evidence: non-admin select returns 0 via RLS
    await pool.query(
      `insert into public.likeness_permissions
        (subject_id, scope, status, permitted_channels, decision_notes, created_by)
       values ($1, 'name', 'draft', '{in_app}', 'SECRET_NOTES', $2)`,
      [created.subject_id, adminId],
    );
    const userNotes = await asRole(pool, { userId, role: "authenticated" }, async (c) => {
      const r = await c.query(`select decision_notes from public.likeness_permissions`);
      return r.rows;
    });
    const anonNotes = await asRole(pool, { role: "anon" }, async (c) => {
      try {
        const r = await c.query(`select decision_notes from public.likeness_permissions`);
        return r.rows;
      } catch {
        return "denied";
      }
    });
    record(
      "private_notes_hidden_from_non_admin",
      userNotes.length === 0 && (anonNotes === "denied" || anonNotes.length === 0),
      { userNotes, anonNotes },
    );

    // Kill switch: disable writes, list still works, create fails
    await pool.query(
      `update public.collectibles_runtime set curated_writes_enabled = false where singleton = true`,
    );
    const listWhileOff = await asRole(pool, { userId: adminId, role: "authenticated" }, async (c) => {
      const r = await c.query(`select * from public.admin_list_historical_players(null, 50, 0)`);
      return r.rows;
    });
    let writeWhileOffDenied = false;
    try {
      await asRole(pool, { userId: adminId, role: "authenticated" }, async (c) => {
        await c.query(
          `select * from public.admin_create_historical_player('X','x-player-off',null,null,'{}',null)`,
        );
      });
    } catch {
      writeWhileOffDenied = true;
    }
    record(
      "reads_ok_writes_blocked_when_kill_switch_off",
      listWhileOff.length >= 1 && writeWhileOffDenied,
      { listed: listWhileOff.length },
    );
    await pool.query(
      `update public.collectibles_runtime set curated_writes_enabled = true where singleton = true`,
    );

    // Unauthorized publish denied for non-admin
    let publishDenied = false;
    try {
      await asRole(pool, { userId, role: "authenticated" }, async (c) => {
        await c.query(
          `select * from public.admin_set_historical_player_status($1, 'published')`,
          [created.historical_player_id],
        );
      });
    } catch {
      publishDenied = true;
    }
    record("non_admin_publish_denied", publishDenied);

    // Duplicate review does not merge (create second with same name requires review)
    let dupRequired = false;
    try {
      await asRole(pool, { userId: adminId, role: "authenticated" }, async (c) => {
        await c.query(
          `select * from public.admin_create_historical_player($1,$2,null,null,'{}',null)`,
          ["MortaL Local", "mortal-local-2"],
        );
      });
    } catch (e) {
      dupRequired = String(e.message || "").toLowerCase().includes("duplicate review");
    }
    record("duplicate_review_no_silent_merge", dupRequired);

    // CSV import dry-run then apply
    const csvRows = parseCsv(csv);
    const provenance =
      "Dataset-level provenance: combined career aggregates are standardized Tier-1/A-Tier and major-finals estimates derived from Liquipedia and eSportStats tournament records.";
    const dry = await asRole(pool, { userId: adminId, role: "authenticated" }, async (c) => {
      const r = await c.query(
        `select * from public.admin_apply_historical_csv_import($1,$2,$3,$4::jsonb,true,false)`,
        [
          "indian_pubg_bgmi_legends_2018_2026.csv",
          results.checksums.csv,
          provenance,
          JSON.stringify(csvRows),
        ],
      );
      return r.rows[0];
    });
    const hpBefore = (
      await pool.query(`select count(*)::int as n from public.historical_players`)
    ).rows[0].n;
    record(
      "import_dry_run_no_writes",
      dry.dry_run === true &&
        dry.batch_id === null &&
        Number(dry.created_players) === 65 &&
        hpBefore === 1,
      { dry, hpBefore },
    );

    const applied = await asRole(pool, { userId: adminId, role: "authenticated" }, async (c) => {
      const r = await c.query(
        `select * from public.admin_apply_historical_csv_import($1,$2,$3,$4::jsonb,false,false)`,
        [
          "indian_pubg_bgmi_legends_2018_2026.csv",
          results.checksums.csv,
          provenance,
          JSON.stringify(csvRows),
        ],
      );
      return r.rows[0];
    });
    const hpAfter = (
      await pool.query(
        `select count(*)::int as n from public.historical_players where source_player_id is not null`,
      )
    ).rows[0].n;
    const published = (
      await pool.query(
        `select count(*)::int as n from public.historical_players where status = 'published'`,
      )
    ).rows[0].n;
    const unverifiedClaims = (
      await pool.query(
        `select count(*)::int as n from public.historical_player_achievement_claims where verification_state = 'imported_unverified'`,
      )
    ).rows[0].n;
    const verifiedClaims = (
      await pool.query(
        `select count(*)::int as n from public.historical_player_achievement_claims where verification_state = 'verified'`,
      )
    ).rows[0].n;
    const rawHasRatings = (
      await pool.query(
        `select count(*)::int as n from public.collectible_import_raw_rows
         where raw_payload ? 'striking_rating'`,
      )
    ).rows[0].n;

    results.import = {
      createdPlayers: Number(applied.created_players),
      reusedPlayers: Number(applied.reused_players),
      duplicateWarnings: Number(applied.duplicate_warnings),
      historicalWithSourceId: hpAfter,
      publishedCount: published,
      unverifiedClaims,
      verifiedClaims,
      rawRowsWithSubjectiveRatings: rawHasRatings,
      batchId: applied.batch_id,
    };

    record(
      "import_apply_creates_drafts",
      Number(applied.created_players) === 65 &&
        hpAfter === 65 &&
        published === 0 &&
        verifiedClaims === 0 &&
        unverifiedClaims > 0 &&
        rawHasRatings === 65,
      results.import,
    );

    // Idempotent re-apply
    const again = await asRole(pool, { userId: adminId, role: "authenticated" }, async (c) => {
      const r = await c.query(
        `select * from public.admin_apply_historical_csv_import($1,$2,$3,$4::jsonb,false,false)`,
        [
          "indian_pubg_bgmi_legends_2018_2026.csv",
          results.checksums.csv,
          provenance,
          JSON.stringify(csvRows),
        ],
      );
      return r.rows[0];
    });
    const hpFinal = (
      await pool.query(
        `select count(*)::int as n from public.historical_players where source_player_id is not null`,
      )
    ).rows[0].n;
    record(
      "import_idempotent_same_checksum",
      again.skipped_existing_batch === true && hpFinal === 65,
      { again, hpFinal },
    );

    // Evidence metadata hidden from non-admin
    const perm = (
      await pool.query(
        `select id from public.likeness_permissions where subject_id = $1 limit 1`,
        [created.subject_id],
      )
    ).rows[0];
    await pool.query(
      `insert into public.collectible_permission_evidence
        (permission_id, subject_id, storage_path, content_type, byte_size, created_by)
       values ($1,$2,$3,'image/png',100,$4)`,
      [
        perm.id,
        created.subject_id,
        `collectibles/${created.subject_id}/${perm.id}/ev.png`,
        adminId,
      ],
    );
    const userEv = await asRole(pool, { userId, role: "authenticated" }, async (c) => {
      const r = await c.query(`select storage_path from public.collectible_permission_evidence`);
      return r.rows;
    });
    record("evidence_metadata_hidden_from_non_admin", userEv.length === 0, {
      userEv,
    });

    // Storage policy definitions exist (HTTP Storage N/A in this harness)
    const storagePolicies = await pool.query(`
      select polname from pg_policy
      where polrelid = 'storage.objects'::regclass
        and polname like 'private-verification collectibles%'`);
    record("storage_collectibles_policies_defined", storagePolicies.rows.length >= 3, {
      policies: storagePolicies.rows,
      note: "Policy text present on stubbed storage.objects; full Storage HTTP not exercised",
    });

    // E2 regression smoke: edition seed + participation RPC still present
    const edition = await pool.query(
      `select slug from public.tcg_editions where slug = 'standard-identity-v1'`,
    );
    record("e2_edition_seed_intact", edition.rows.length === 1);

    const allPass = Object.values(results.tests).every((t) => t.pass);
    results.verdict = allPass ? "PASS" : "FAIL";
    results.finishedAt = new Date().toISOString();
  } catch (err) {
    results.verdict = "FAIL";
    results.fatal = String(err?.stack || err);
    console.error(results.fatal);
  } finally {
    if (pool) await pool.end().catch(() => {});
    try {
      await pg.stop();
    } catch {
      /* ignore */
    }
    try {
      rmSync(dataDir, { recursive: true, force: true });
    } catch {
      /* ignore */
    }
    writeFileSync(REPORT_JSON, JSON.stringify(results, null, 2));
    console.log(`\nVerdict: ${results.verdict}`);
    console.log(`Results: ${REPORT_JSON}`);
  }

  process.exit(results.verdict === "PASS" ? 0 : 1);
}

main();
