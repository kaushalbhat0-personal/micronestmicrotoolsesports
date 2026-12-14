/**
 * Read-only production probes via service role (no mutations).
 * Does not print secrets.
 */
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "docs/product-development/P30-tcg/.b2-prod-rest-probe.json");

function load(p) {
  const o = {};
  try {
    for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (!m) continue;
      let v = m[2].trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1);
      }
      o[m[1]] = v;
    }
  } catch {
    /* ignore */
  }
  return o;
}

const env = { ...load(join(ROOT, ".env")), ...load(join(ROOT, ".env.local")) };
const URL = env.NEXT_PUBLIC_SUPABASE_URL || "";
const SERVICE = env.SUPABASE_SERVICE_ROLE_KEY || "";
const PROJECT_REF = "knniommcyyhbyiwljisk";

const out = {
  projectOk: URL.includes(PROJECT_REF),
  tables: {},
  storage: {},
};

const admin = createClient(URL, SERVICE, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const tables = [
  "historical_players",
  "collectible_subjects",
  "likeness_permissions",
  "collectible_permission_evidence",
  "collectibles_runtime",
  "tcg_identity_runtime",
  "tcg_player_cards",
  "tcg_editions",
];

for (const t of tables) {
  const { error, count } = await admin.from(t).select("*", { count: "exact", head: true });
  out.tables[t] = error
    ? { ok: false, code: error.code, message: String(error.message).slice(0, 120) }
    : { ok: true, count };
}

{
  const { data, error } = await admin.storage.listBuckets();
  out.storage.buckets = error
    ? { ok: false }
    : (data || []).map((b) => ({ id: b.id, public: b.public }));
}

{
  const { data, error } = await admin.storage
    .from("private-verification")
    .list("collectibles", { limit: 20 });
  out.storage.collectiblesPrefix = error
    ? { ok: false, message: String(error.message).slice(0, 120) }
    : { ok: true, entryCount: (data || []).length, names: (data || []).map((x) => x.name).slice(0, 10) };
}

{
  const { data, error } = await admin.storage.from("private-verification").list("", { limit: 30 });
  out.storage.root = error
    ? { ok: false }
    : { ok: true, folders: (data || []).map((x) => x.name) };
}

{
  const { data, error } = await admin
    .from("tcg_identity_runtime")
    .select("writes_enabled")
    .eq("singleton", true)
    .maybeSingle();
  out.tcgKillSwitch = error ? { ok: false } : { ok: true, writes_enabled: data?.writes_enabled };
}

writeFileSync(OUT, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
