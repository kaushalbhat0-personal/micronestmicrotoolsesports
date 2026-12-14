/**
 * P30.2-B2 — Diagnose B1 import duplicate warnings (embedded-postgres).
 * No production access. No merges.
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
const PORT = 54343;
const OUT = join(ROOT, "docs/product-development/P30-tcg/.b2-duplicate-diagnose.json");

function sha(s) {
  return createHash("sha256").update(s).digest("hex").toUpperCase();
}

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

function parseCsv(content) {
  const lines = content
    .replace(/^\uFEFF/, "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((l) => l.trim());
  const hdr = splitLine(lines[0]);
  return lines.slice(1).map((line) => {
    const cols = splitLine(line);
    const obj = {};
    for (let c = 0; c < hdr.length; c++) obj[hdr[c]] = (cols[c] ?? "").trim();
    return obj;
  });
}

const BOOTSTRAP = `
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
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
create or replace function public.handle_updated_at()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin new.updated_at = now(); return new; end; $$;
create table public.app_users (
  id uuid primary key, status text not null default 'active',
  suspended_at timestamptz null, suspension_reason text null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.platform_admins (
  user_id uuid primary key references public.app_users(id),
  granted_by uuid null, granted_at timestamptz not null default now(), reason text null
);
create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.platform_admins pa
    join public.app_users au on au.id = pa.user_id
    where pa.user_id = auth.uid() and au.status = 'active'
  );
$$;
grant execute on function public.is_super_admin() to authenticated;
create table public.player_profiles (
  user_id uuid primary key references public.app_users(id),
  handle text not null, display_name text not null, avatar_path text null, bio text null,
  country_code char(2) null, is_discoverable boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.games (
  key text primary key, name text not null, short_name text not null,
  is_active boolean not null default true, created_at timestamptz not null default now()
);
insert into public.games values ('bgmi','BGMI','BGMI',true,now());
create table public.player_game_profiles (
  id uuid primary key default gen_random_uuid(),
  player_user_id uuid not null references public.player_profiles(user_id),
  game_key text not null references public.games(key), ign text not null,
  primary_role text null, play_modes text[] not null default '{}', region_code text null,
  availability text[] not null default '{}', is_visible boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique(player_user_id, game_key)
);
create or replace function public.player_profile_is_complete(p_user_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select true;
$$;
create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text not null);
create table if not exists storage.objects (
  id uuid primary key default gen_random_uuid(), bucket_id text, name text not null, owner uuid null
);
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$
  select string_to_array(name, '/');
$$;
insert into storage.buckets values ('private-verification','private-verification') on conflict do nothing;
`;

async function main() {
  const e2 = readFileSync(
    join(ROOT, "supabase/migrations/20261214000003_p30_1_e2_tcg_identity_registry.sql"),
    "utf8",
  );
  const b = readFileSync(
    join(ROOT, "supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql"),
    "utf8",
  );
  const b1 = readFileSync(
    join(ROOT, "supabase/migrations/20261215000002_p30_2_b1_reads_and_historical_import.sql"),
    "utf8",
  );
  const csvContent = readFileSync(
    join(ROOT, "docs/product-development/P30-tcg/datasets/indian_pubg_bgmi_legends_2018_2026.csv"),
    "utf8",
  );
  const rows = parseCsv(csvContent);
  const report = {
    csvSha256: sha(csvContent),
    warnings: [],
    samePersonAssessments: [],
    verdictNotes: [],
  };

  const dataDir = mkdtempSync(join(tmpdir(), "p30-b2-dup-"));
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
    await pg.createDatabase("b2_dup");
    pool = new Pool({
      host: "127.0.0.1",
      port: PORT,
      user: "postgres",
      password: "postgres",
      database: "b2_dup",
    });
    await pool.query(BOOTSTRAP);
    await pool.query(e2);
    await pool.query(b);
    await pool.query(b1);

    const adminId = randomUUID();
    await pool.query(`insert into auth.users values ($1,'a@ex.com')`, [adminId]);
    await pool.query(`insert into public.app_users (id,status) values ($1,'active')`, [adminId]);
    await pool.query(
      `insert into public.player_profiles (user_id,handle,display_name,bio) values ($1,'adm01','Admin','bio')`,
      [adminId],
    );
    await pool.query(`insert into public.platform_admins (user_id,reason) values ($1,'b2')`, [
      adminId,
    ]);

    // Mirror B1 fixture: MortaL Local draft without source_player_id
    await pool.query("select set_config('request.jwt.claim.sub', $1, false)", [adminId]);
    await pool.query("set role authenticated");
    const fixture = await pool.query(
      `select * from public.admin_create_historical_player($1,$2,$3,$4,$5,null)`,
      ["MortaL Local", "mortal-local", "bio", "bgmi", []],
    );
    await pool.query("reset role");
    const fixtureRow = fixture.rows[0];

    // Diagnose per-row warnings while simulating apply inserts
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const sourceId = row.player_id;
      const ign = row.ign;
      const dbHits = await pool.query(
        `
        select h.id, h.display_name, h.normalized_display_name, h.source_player_id, h.status
        from public.historical_players h
        where h.normalized_display_name = public.collectibles_normalize_display_name($1)
          and h.status <> 'retired'
          and (h.source_player_id is distinct from $2)
        `,
        [ign, sourceId],
      );
      const inFileHits = await pool.query(
        `
        select ord::int as source_row_number,
               row->>'player_id' as player_id,
               row->>'ign' as ign,
               public.collectibles_normalize_display_name(row->>'ign') as normalized
        from jsonb_array_elements($1::jsonb) with ordinality as t(row, ord)
        where ord < $2
          and public.collectibles_normalize_display_name(row->>'ign')
              = public.collectibles_normalize_display_name($3)
          and nullif(btrim(coalesce(row->>'player_id','')), '') is distinct from $4
        `,
        [JSON.stringify(rows), i + 1, ign, sourceId],
      );

      if (dbHits.rows.length || inFileHits.rows.length) {
        report.warnings.push({
          imported: {
            sourceRowNumber: i + 1,
            playerId: sourceId,
            ign,
            normalized: (
              await pool.query(
                `select public.collectibles_normalize_display_name($1) as n`,
                [ign],
              )
            ).rows[0].n,
            realName: row.real_name,
            era: row.era,
            status: row.status,
          },
          dbConflicts: dbHits.rows,
          inFileConflicts: inFileHits.rows,
          matchingField: "normalized_display_name / IGN",
          trigger:
            dbHits.rows.length && inFileHits.rows.length
              ? "db_and_infile"
              : dbHits.rows.length
                ? "existing_historical_normalized_ign"
                : "infile_normalized_ign",
        });
      }

      // Insert as import would (simplified) so later rows see prior imports
      const norm = (
        await pool.query(`select public.collectibles_normalize_display_name($1) as n`, [ign])
      ).rows[0].n;
      const existing = await pool.query(
        `select id from public.historical_players where source_player_id = $1`,
        [sourceId],
      );
      if (!existing.rows.length) {
        let slug = ign
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        if (slug.length < 3) slug = `hp-${sourceId}`;
        while (
          (
            await pool.query(`select 1 from public.collectible_subjects where slug=$1`, [slug])
          ).rows.length
        ) {
          slug = `${slug.slice(0, 50)}-${Math.random().toString(36).slice(2, 8)}`;
        }
        const hp = await pool.query(
          `insert into public.historical_players
            (display_name, normalized_display_name, status, created_by, source_player_id, primary_game_key)
           values ($1,$2,'draft',$3,$4,'bgmi') returning id`,
          [ign, norm, adminId, sourceId],
        );
        await pool.query(
          `insert into public.collectible_subjects
            (kind, slug, historical_player_id, status, created_by)
           values ('historical',$1,$2,'active',$3)`,
          [slug, hp.rows[0].id, adminId],
        );
      }
    }

    for (const w of report.warnings) {
      const conflict = w.dbConflicts[0] || null;
      const samePerson =
        conflict &&
        conflict.display_name &&
        w.imported.ign &&
        conflict.display_name.replace(/\s+/g, "").toLowerCase() ===
          w.imported.ign.replace(/\s+/g, "").toLowerCase()
          ? "possible_same_handle_variant"
          : conflict &&
              conflict.normalized_display_name === w.imported.normalized &&
              conflict.source_player_id == null
            ? "cannot_establish_same_person_without_more_evidence"
            : "cannot_establish_same_person";

      report.samePersonAssessments.push({
        importedPlayerId: w.imported.playerId,
        importedIgn: w.imported.ign,
        conflictingDisplayName: conflict?.display_name ?? w.inFileConflicts[0]?.ign ?? null,
        conflictingSourcePlayerId: conflict?.source_player_id ?? w.inFileConflicts[0]?.player_id ?? null,
        assessment: samePerson,
        evidenceAvailable: [
          "normalized IGN match",
          conflict?.source_player_id == null ? "fixture lacked source_player_id" : null,
          "no DOB/real_name equality proof required for auto-merge (disabled)",
        ].filter(Boolean),
        evidenceMissing: [
          "independent identity documents",
          "player-specific Liquipedia confirmation",
          "explicit Super Admin merge decision",
        ],
        action: "retain_both_drafts_manual_review",
      });
    }

    report.fixture = {
      historicalPlayerId: fixtureRow.historical_player_id,
      subjectId: fixtureRow.subject_id,
      slug: fixtureRow.slug,
      displayName: "MortaL Local",
      normalized: (
        await pool.query(
          `select public.collectibles_normalize_display_name('MortaL Local') as n`,
        )
      ).rows[0].n,
      sourcePlayerId: null,
      note: "B1 verify harness created this draft before CSV apply",
    };
    report.warningCount = report.warnings.length;
    writeFileSync(OUT, JSON.stringify(report, null, 2));
    console.log(`warnings=${report.warningCount}`);
    console.log(JSON.stringify(report.warnings, null, 2));
    console.log(`wrote ${OUT}`);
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
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
