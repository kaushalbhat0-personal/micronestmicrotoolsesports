import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, "")];
    }),
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url?.includes("knniommcyyhbyiwljisk")) {
  console.error("STOP: unexpected project URL");
  process.exit(2);
}

const admin = createClient(url, service, { auth: { persistSession: false } });

const metaSql = `
select
  p.proname,
  pg_get_function_identity_arguments(p.oid) as identity_args,
  pg_get_function_result(p.oid) as result,
  p.prosecdef as security_definer,
  p.proconfig as config,
  (
    select coalesce(json_agg(json_build_object('grantee', grantee, 'privilege', privilege_type)), '[]'::json)
    from information_schema.routine_privileges rp
    where rp.specific_schema = 'public'
      and rp.routine_name = 'search_teams'
  ) as grants
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname = 'search_teams'
order by 2;
`;

const { data: meta, error: metaErr } = await admin.rpc("exec_sql", { query: metaSql }).maybeSingle?.() ?? { data: null, error: { message: "no-exec" } };
// Prefer direct PostgREST-unavailable path: use postgres via REST not available.
// Fallback: call information via a one-off using service role + rpc if exists.

async function query(sql) {
  const res = await fetch(`${url}/rest/v1/rpc/`, { method: "OPTIONS" });
  // Use pg via supabase management is not available. Use service client with raw SQL through unsupported path.
  return null;
}

// Use supabase-js: create a temporary approach with Database REST on a known helper.
// Many projects expose nothing; instead use the postgres connection string if present without printing it.
const dbUrl = env.DATABASE_URL || env.SUPABASE_DB_URL || env.POSTGRES_URL;
if (!dbUrl) {
  console.log("NO_DIRECT_DB_URL");
} else {
  console.log("HAS_DIRECT_DB_URL");
}

// Probe current 5-arg RPC via anon
const anonClient = createClient(url, anon, { auth: { persistSession: false } });
const { data: sample, error: sampleErr } = await anonClient.rpc("search_teams", {
  p_game: null,
  p_region: null,
  p_query: null,
  p_limit: 3,
  p_offset: 0,
});
console.log(JSON.stringify({
  sampleOk: !sampleErr,
  sampleErr: sampleErr?.message ?? null,
  sampleCount: Array.isArray(sample) ? sample.length : null,
  sampleKeys: Array.isArray(sample) && sample[0] ? Object.keys(sample[0]) : null,
  recruitingValues: Array.isArray(sample) ? [...new Set(sample.map((r) => r.recruiting))] : null,
}, null, 2));

// Probe 6-arg before apply (expect fail or ignore)
const { data: six, error: sixErr } = await anonClient.rpc("search_teams", {
  p_game: null,
  p_region: null,
  p_query: null,
  p_limit: 3,
  p_offset: 0,
  p_recruiting: true,
});
console.log(JSON.stringify({
  sixArgBefore: !sixErr,
  sixErr: sixErr?.message ?? null,
  sixCount: Array.isArray(six) ? six.length : null,
}, null, 2));
