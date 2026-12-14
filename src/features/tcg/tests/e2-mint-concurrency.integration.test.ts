/**
 * P30.1-E2 R2 — concurrent mint integration.
 *
 * Requires:
 * - TCG_E2_TEST_MODE=1
 * - NEXT_PUBLIC_SUPABASE_URL / ANON / SERVICE keys
 * - Migration 20261214000003 applied on the target project
 *
 * Does NOT apply migrations. Skips closed when unavailable.
 * Live production verification without the flag: NOT TESTED.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const ENABLED = process.env.TCG_E2_TEST_MODE === "1";
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const SERVER_SIDE = typeof window === "undefined";

const RUN_ID = `tcge2_${Date.now().toString(36)}`;
const EMAIL = `${RUN_ID}@example.com`;
const PASSWORD = `T3st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}!xQ`;
const HANDLE = `t${Date.now().toString(36).slice(-8)}`;

function anonClient(): SupabaseClient {
  return createClient(URL, ANON, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function authedClient(accessToken: string): SupabaseClient {
  return createClient(URL, ANON, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function adminClient(): SupabaseClient {
  return createClient(URL, SERVICE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

let accessToken = "";
let userId = "";
let migrationReady = false;

describe.skipIf(!ENABLED || !SERVER_SIDE || !URL || !ANON || !SERVICE)(
  "P30.1-E2 R2 concurrent mint integration",
  () => {
    beforeAll(async () => {
      const admin = adminClient();
      const probe = await admin.from("tcg_editions").select("slug").eq("slug", "standard-identity-v1").maybeSingle();
      if (probe.error) {
        migrationReady = false;
        return;
      }
      migrationReady = true;

      const anon = anonClient();
      const { data, error } = await anon.auth.signUp({ email: EMAIL, password: PASSWORD });
      if (error) throw new Error(`signUp failed: ${error.message}`);
      let session = data.session;
      if (!session) {
        const retry = await anon.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
        if (retry.error || !retry.data.session) {
          throw new Error("No session for TCG E2 concurrent test identity");
        }
        session = retry.data.session;
      }
      accessToken = session.access_token;
      userId = session.user.id;

      await admin.from("app_users").upsert({ id: userId, status: "active" });
      await admin.from("player_profiles").upsert({
        user_id: userId,
        handle: HANDLE,
        display_name: "TCG E2 Concurrent",
        bio: "integration",
        is_discoverable: false,
      });
      // Ensure a game profile exists so profile completeness helpers stay happy if needed later.
      await admin.from("player_game_profiles").upsert({
        player_user_id: userId,
        game_key: "bgmi",
        ign: "TCG_E2",
        is_visible: true,
        play_modes: ["squad"],
        availability: ["weekend"],
      });
    }, 180_000);

    afterAll(async () => {
      if (!SERVICE || !URL || !userId) return;
      const admin = adminClient();
      await admin.from("tcg_player_cards").delete().eq("user_id", userId);
      await admin.from("tcg_card_participation").delete().eq("user_id", userId);
      await admin.from("player_game_profiles").delete().eq("player_user_id", userId);
      await admin.from("player_profiles").delete().eq("user_id", userId);
      await admin.from("app_users").delete().eq("id", userId);
      await admin.auth.admin.deleteUser(userId);
    }, 120_000);

    it("converges concurrent mint calls on a single active card", async () => {
      if (!migrationReady) {
        expect.fail(
          "Migration 20261214000003 not applied on target — concurrent mint NOT TESTED. Apply locally first; do not claim production verification.",
        );
      }
      const client = authedClient(accessToken);
      const { error: partErr } = await client.rpc("set_tcg_card_participation", {
        p_value: true,
      });
      expect(partErr).toBeNull();

      const results = await Promise.all(
        Array.from({ length: 8 }, () =>
          client.rpc("mint_or_activate_standard_identity_card"),
        ),
      );

      for (const result of results) {
        expect(result.error).toBeNull();
        expect(result.data?.[0]?.status).toBe("active");
      }

      const serials = new Set(
        results.map((r) => (r.data as Array<{ serial_label: string }> | null)?.[0]?.serial_label),
      );
      expect(serials.size).toBe(1);

      const admin = adminClient();
      const { data: cards, error } = await admin
        .from("tcg_player_cards")
        .select("id, status, serial_label")
        .eq("user_id", userId)
        .eq("status", "active");
      expect(error).toBeNull();
      expect(cards?.length).toBe(1);
    }, 120_000);
  },
);
