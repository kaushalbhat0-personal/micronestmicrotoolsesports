import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvFile(path) {
  const out = {};
  try {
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
  } catch {
    /* */
  }
  return out;
}

const env = {
  ...loadEnvFile(join(ROOT, ".env")),
  ...loadEnvFile(join(ROOT, ".env.local")),
};

const client = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const signIn = await client.auth.signInWithPassword({
  email: env.P28_SUPERADMIN_EMAIL,
  password: env.P28_SUPERADMIN_PASSWORD,
});
if (signIn.error) {
  console.log("FAIL signin");
  process.exit(1);
}

const q = await client
  .from("historical_players")
  .select(
    "id,display_name,status,verification_state,era_label,proposed_rarity_tier,collectible_subjects!inner(id,slug)",
  )
  .limit(5);

console.log(
  JSON.stringify(
    {
      ok: !q.error,
      error: q.error ? q.error.message : null,
      count: (q.data || []).length,
      sample: (q.data || []).map((r) => ({
        name: r.display_name,
        status: r.status,
        slug: Array.isArray(r.collectible_subjects)
          ? r.collectible_subjects[0]?.slug
          : r.collectible_subjects?.slug,
      })),
    },
    null,
    2,
  ),
);

const all = await client
  .from("historical_players")
  .select("id", { count: "exact", head: true });
console.log(
  JSON.stringify({ totalExact: all.count, error: all.error && all.error.message }, null, 2),
);
