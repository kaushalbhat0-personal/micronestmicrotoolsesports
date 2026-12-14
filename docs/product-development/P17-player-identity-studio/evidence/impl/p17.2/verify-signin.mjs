import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "node:fs";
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

const man = JSON.parse(
  readFileSync(
    "docs/product-development/P17-player-identity-studio/evidence/impl/p17.2/temp-users.manifest.json",
    "utf8",
  ),
);
const sec = JSON.parse(
  readFileSync(join(process.env.TEMP, "fragix-p172-temp-user-secrets.json"), "utf8"),
);
const u = man.users[0];
const pwd = sec.passwordByEmail[u.email];
const anon = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);
const { data, error } = await anon.auth.signInWithPassword({
  email: u.email,
  password: pwd,
});
console.log(
  JSON.stringify(
    {
      ok: !error,
      err: error?.message ?? null,
      user: data.user?.id ?? null,
      hasSession: Boolean(data.session),
      pwdLen: typeof pwd === "string" ? pwd.length : 0,
    },
    null,
    2,
  ),
);
