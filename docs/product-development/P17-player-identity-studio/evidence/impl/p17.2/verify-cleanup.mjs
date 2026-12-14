import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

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

const AUTH = "48de886c-3295-43d5-81e9-8726162a4b31";
const HANDLE = "p172mx0ofkjcpl";
const PROTECTED = "kaushalbhat0@gmail.com";

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } },
);

const { data: authUser, error: authErr } = await admin.auth.admin.getUserById(AUTH);
const { data: profile } = await admin
  .from("player_profiles")
  .select("user_id, handle")
  .eq("user_id", AUTH)
  .maybeSingle();
const { data: byHandle } = await admin
  .from("player_profiles")
  .select("user_id, handle")
  .eq("handle", HANDLE)
  .maybeSingle();
const { data: games } = await admin
  .from("player_game_profiles")
  .select("game_key")
  .eq("player_user_id", AUTH);
const { data: cases } = await admin
  .from("player_bgmi_ownership_cases")
  .select("id")
  .eq("player_id", AUTH);
const { data: listed } = await admin.storage.from("public-avatars").list(AUTH);
const { data: permanentProfile } = await admin
  .from("player_profiles")
  .select("user_id, handle, display_name")
  .eq("handle", "kaushal1701")
  .maybeSingle();
const { data: permanentAdminRow } = permanentProfile
  ? await admin
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", permanentProfile.user_id)
      .maybeSingle()
  : { data: null };

const pub = await fetch(`http://localhost:3017/players/${HANDLE}`);
const pubStatus = pub.status;
const pubText = await pub.text();
const pubGone = pubStatus >= 400 || /not found|doesn't exist|do not exist|missing/i.test(pubText);

console.log(
  JSON.stringify(
    {
      authGone: !authUser?.user,
      authErr: authErr?.message ?? null,
      profileGone: !profile,
      handleGone: !byHandle,
      gamesGone: (games ?? []).length === 0,
      casesGone: (cases ?? []).length === 0,
      storageEmpty: (listed ?? []).length === 0,
      publicProfileGone: pubGone,
      publicStatus: pubStatus,
      permanentProfileIntact: Boolean(permanentProfile),
      permanentAdminGrantIntact: Boolean(permanentAdminRow),
      permanentHandle: permanentProfile?.handle ?? null,
    },
    null,
    2,
  ),
);
