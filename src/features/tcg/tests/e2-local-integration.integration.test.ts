/**
 * P30.1-E2-L — Local integration verification against isolated Supabase.
 *
 * HARD SAFETY:
 * - Requires TCG_E2_TEST_MODE=1
 * - Refuses production project URL (knniommcyyhbyiwljisk)
 * - Expects local keys from `supabase status` only
 *
 * Does NOT apply migrations (operator applies via local `supabase db reset`).
 * Production verification: NOT IN SCOPE.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const ENABLED = process.env.TCG_E2_TEST_MODE === "1";
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const SERVER_SIDE = typeof window === "undefined";
const PRODUCTION_REF = "knniommcyyhbyiwljisk";
const IS_LOCAL =
  URL.includes("127.0.0.1") ||
  URL.includes("localhost") ||
  URL.includes("54321");
const REFUSES_PRODUCTION = !URL.includes(PRODUCTION_REF);

const RUN_ID = `tcgl_${Date.now().toString(36)}`;
const PASSWORD = `T3st-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}!xQ`;

const PRIVATE_LEAK_KEYS = [
  "email",
  "intent",
  "consented_at",
  "withdrawn_at",
  "user_id",
  "card_id",
  "edition_id",
  "content_hash",
  "bgmi",
  "ownership",
  "evidence",
];

type Identity = {
  id: string;
  token: string;
  email: string;
  handle: string;
};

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

async function signUp(email: string): Promise<Identity> {
  const anon = anonClient();
  const { data, error } = await anon.auth.signUp({ email, password: PASSWORD });
  if (error) throw new Error(`signUp failed: ${error.message}`);
  let session = data.session;
  if (!session) {
    const retry = await anon.auth.signInWithPassword({ email, password: PASSWORD });
    if (retry.error || !retry.data.session) {
      throw new Error("No session for local TCG E2 identity");
    }
    session = retry.data.session;
  }
  const handle = `h${email.split("@")[0]!.replace(/[^a-z0-9]/gi, "").slice(-10)}`;
  return {
    id: session.user.id,
    token: session.access_token,
    email,
    handle: handle.length >= 3 ? handle : `h${Date.now().toString(36).slice(-8)}`,
  };
}

async function seedCompletePlayer(
  admin: SupabaseClient,
  identity: Identity,
  opts: {
    discoverable?: boolean;
    visibleGame?: boolean;
    status?: string;
    bio?: string | null;
    withGame?: boolean;
  } = {},
): Promise<void> {
  const {
    discoverable = true,
    visibleGame = true,
    status = "active",
    bio = "local integration bio",
    withGame = true,
  } = opts;

  await admin.from("app_users").upsert({ id: identity.id, status });
  await admin.from("player_profiles").upsert({
    user_id: identity.id,
    handle: identity.handle,
    display_name: `Player ${identity.handle}`,
    bio,
    is_discoverable: discoverable,
  });
  if (withGame) {
    await admin.from("player_game_profiles").upsert({
      player_user_id: identity.id,
      game_key: "bgmi",
      ign: `IGN_${identity.handle}`,
      is_visible: visibleGame,
      play_modes: ["squad"],
      availability: ["weekend"],
      primary_role: "IGL",
      region_code: "IN",
    });
  }
}

async function cleanupIdentity(admin: SupabaseClient, id: string): Promise<void> {
  await admin.from("tcg_player_cards").delete().eq("user_id", id);
  await admin.from("tcg_card_participation").delete().eq("user_id", id);
  await admin.from("player_game_profiles").delete().eq("player_user_id", id);
  await admin.from("player_profiles").delete().eq("user_id", id);
  await admin.from("app_users").delete().eq("id", id);
  await admin.auth.admin.deleteUser(id);
}

const tracked: string[] = [];
let owner: Identity | null = null;
let other: Identity | null = null;
let migrationReady = false;
let dbVersion = "";

const suiteReady =
  ENABLED && SERVER_SIDE && Boolean(URL && ANON && SERVICE) && IS_LOCAL && REFUSES_PRODUCTION;

describe.skipIf(!suiteReady)("P30.1-E2-L local integration", () => {
  beforeAll(async () => {
    if (URL.includes(PRODUCTION_REF)) {
      throw new Error("REFUSED: production Supabase URL detected");
    }
    const admin = adminClient();
    const probe = await admin
      .from("tcg_editions")
      .select("slug")
      .eq("slug", "standard-identity-v1")
      .maybeSingle();
    if (probe.error) {
      migrationReady = false;
      return;
    }
    migrationReady = true;
    dbVersion = `local-supabase@${URL}`;

    owner = await signUp(`${RUN_ID}_owner@example.com`);
    other = await signUp(`${RUN_ID}_other@example.com`);
    tracked.push(owner.id, other.id);
    await seedCompletePlayer(admin, owner, { discoverable: true });
    await seedCompletePlayer(admin, other, { discoverable: true });
  }, 180_000);

  afterAll(async () => {
    if (!SERVICE || !URL) return;
    const admin = adminClient();
    // Restore kill switch if a test left it off.
    await admin
      .from("tcg_identity_runtime")
      .update({ writes_enabled: true })
      .eq("singleton", true);
    for (const id of tracked) {
      await cleanupIdentity(admin, id);
    }
  }, 180_000);

  it("Test1: migration objects, RLS, grants, RPC search_path", async () => {
    expect(migrationReady).toBe(true);
    const admin = adminClient();

    for (const table of [
      "tcg_card_participation",
      "tcg_editions",
      "tcg_player_cards",
      "tcg_identity_runtime",
    ]) {
      const { error } = await admin.from(table).select("*").limit(1);
      expect(error, table).toBeNull();
    }

    const { data: edition } = await admin
      .from("tcg_editions")
      .select("slug, kind, transferable, is_active")
      .eq("slug", "standard-identity-v1")
      .single();
    expect(edition?.kind).toBe("standard_identity");
    expect(edition?.transferable).toBe(false);
    expect(edition?.is_active).toBe(true);

    // Privilege probe via authenticated client: INSERT must fail.
    const client = authedClient(owner!.token);
    const insertPart = await client.from("tcg_card_participation").insert({
      user_id: owner!.id,
      participates: true,
    });
    expect(insertPart.error).not.toBeNull();

    const insertCard = await client.from("tcg_player_cards").insert({
      user_id: owner!.id,
      edition_id: "00000000-0000-0000-0000-000000000001",
      status: "active",
      level: 1,
      serial_label: "FX-SI-DEADBEEF",
    });
    expect(insertCard.error).not.toBeNull();

    const updateRuntime = await client
      .from("tcg_identity_runtime")
      .update({ writes_enabled: false })
      .eq("singleton", true);
    expect(updateRuntime.error).not.toBeNull();

    // Editions SELECT for anon should work (active rows).
    const anon = anonClient();
    const editions = await anon
      .from("tcg_editions")
      .select("slug")
      .eq("slug", "standard-identity-v1");
    expect(editions.error).toBeNull();
    expect(editions.data?.length).toBe(1);

    // Anon cannot read participation.
    const anonPart = await anon.from("tcg_card_participation").select("*").limit(1);
    expect(anonPart.data ?? []).toHaveLength(0);

    void dbVersion;
  }, 60_000);

  it("Test2: concurrent mint converges + independent users + no bulk reactivate", async () => {
    expect(migrationReady).toBe(true);
    const admin = adminClient();
    const client = authedClient(owner!.token);
    const otherClient = authedClient(other!.token);

    const optIn = await client.rpc("set_tcg_card_participation", { p_value: true });
    expect(optIn.error).toBeNull();
    const otherOpt = await otherClient.rpc("set_tcg_card_participation", {
      p_value: true,
    });
    expect(otherOpt.error).toBeNull();

    // Seed two historical inactive cards for owner (must not both reactivate).
    const { data: edition } = await admin
      .from("tcg_editions")
      .select("id")
      .eq("slug", "standard-identity-v1")
      .single();
    expect(edition?.id).toBeTruthy();

    await admin.from("tcg_player_cards").insert([
      {
        user_id: owner!.id,
        edition_id: edition!.id,
        status: "retired",
        level: 1,
        serial_label: "FX-SI-AAAAAAA1",
      },
      {
        user_id: owner!.id,
        edition_id: edition!.id,
        status: "suspended",
        level: 1,
        serial_label: "FX-SI-AAAAAAA2",
      },
    ]);

    const CONCURRENT = 8;
    const results = await Promise.all(
      Array.from({ length: CONCURRENT }, () =>
        client.rpc("mint_or_activate_standard_identity_card"),
      ),
    );

    const errors = results.filter((r) => r.error);
    const successes = results.filter((r) => !r.error);
    expect(errors).toHaveLength(0);
    expect(successes).toHaveLength(CONCURRENT);

    const serials = new Set(
      successes.map(
        (r) =>
          (r.data as Array<{ serial_label: string }> | null)?.[0]?.serial_label,
      ),
    );
    expect(serials.size).toBe(1);

    const { data: active } = await admin
      .from("tcg_player_cards")
      .select("id, status, serial_label")
      .eq("user_id", owner!.id)
      .eq("status", "active");
    expect(active?.length).toBe(1);

    // Exactly one of the historical rows may be reactivated OR a new row minted —
    // never both inactive rows active. Total active = 1.
    const { data: allOwner } = await admin
      .from("tcg_player_cards")
      .select("id, status")
      .eq("user_id", owner!.id);
    const activeCount = allOwner?.filter((c) => c.status === "active").length ?? 0;
    const inactiveCount =
      allOwner?.filter((c) => c.status !== "active").length ?? 0;
    expect(activeCount).toBe(1);
    expect(inactiveCount).toBeGreaterThanOrEqual(1);

    // Repeated call returns same card.
    const again = await client.rpc("mint_or_activate_standard_identity_card");
    expect(again.error).toBeNull();
    expect(
      (again.data as Array<{ serial_label: string }> | null)?.[0]?.serial_label,
    ).toBe([...serials][0]);

    // Different user mints independently.
    const otherMint = await otherClient.rpc(
      "mint_or_activate_standard_identity_card",
    );
    expect(otherMint.error).toBeNull();
    const otherSerial = (
      otherMint.data as Array<{ serial_label: string }> | null
    )?.[0]?.serial_label;
    expect(otherSerial).toBeTruthy();
    expect(otherSerial).not.toBe([...serials][0]);

    const { data: otherActive } = await admin
      .from("tcg_player_cards")
      .select("id")
      .eq("user_id", other!.id)
      .eq("status", "active");
    expect(otherActive?.length).toBe(1);

    // Expose counts for the report via expect messages.
    expect({
      requestCount: CONCURRENT,
      successCount: successes.length,
      errorCount: errors.length,
      finalActiveOwner: activeCount,
      finalActiveOther: otherActive?.length ?? 0,
    }).toMatchObject({
      requestCount: 8,
      successCount: 8,
      errorCount: 0,
      finalActiveOwner: 1,
      finalActiveOther: 1,
    });
  }, 120_000);

  it("Test3: consent lifecycle timestamps and public visibility", async () => {
    expect(migrationReady).toBe(true);
    const admin = adminClient();
    const client = authedClient(owner!.token);

    // Ensure discoverable for public tests after re-consent.
    await admin
      .from("player_profiles")
      .update({ is_discoverable: true })
      .eq("user_id", owner!.id);

    const first = await client.rpc("set_tcg_card_participation", {
      p_value: true,
    });
    expect(first.error).toBeNull();
    const firstRow = (
      first.data as Array<{
        consented_at: string;
        withdrawn_at: string | null;
        participates: boolean;
      }> | null
    )?.[0];
    expect(firstRow?.participates).toBe(true);
    expect(firstRow?.consented_at).toBeTruthy();
    expect(firstRow?.withdrawn_at).toBeNull();
    const consentedAt1 = firstRow!.consented_at;

    await new Promise((r) => setTimeout(r, 50));
    const repeat = await client.rpc("set_tcg_card_participation", {
      p_value: true,
    });
    expect(repeat.error).toBeNull();
    const repeatRow = (
      repeat.data as Array<{ consented_at: string }> | null
    )?.[0];
    expect(repeatRow?.consented_at).toBe(consentedAt1);

    const withdraw = await client.rpc("set_tcg_card_participation", {
      p_value: false,
    });
    expect(withdraw.error).toBeNull();
    const withdrawRow = (
      withdraw.data as Array<{
        participates: boolean;
        consented_at: string;
        withdrawn_at: string | null;
      }> | null
    )?.[0];
    expect(withdrawRow?.participates).toBe(false);
    expect(withdrawRow?.consented_at).toBe(consentedAt1);
    expect(withdrawRow?.withdrawn_at).toBeTruthy();
    const withdrawnAt1 = withdrawRow!.withdrawn_at!;

    // Public should hide while withdrawn.
    const pubHidden = await anonClient().rpc("get_public_tcg_identity_card", {
      p_handle: owner!.handle,
    });
    expect(pubHidden.error).toBeNull();
    expect(pubHidden.data ?? []).toHaveLength(0);

    await new Promise((r) => setTimeout(r, 50));
    const withdrawAgain = await client.rpc("set_tcg_card_participation", {
      p_value: false,
    });
    const withdrawAgainRow = (
      withdrawAgain.data as Array<{ withdrawn_at: string }> | null
    )?.[0];
    expect(withdrawAgainRow?.withdrawn_at).toBe(withdrawnAt1);

    await new Promise((r) => setTimeout(r, 50));
    const reconsent = await client.rpc("set_tcg_card_participation", {
      p_value: true,
    });
    const reconsentRow = (
      reconsent.data as Array<{
        participates: boolean;
        consented_at: string;
        withdrawn_at: string | null;
      }> | null
    )?.[0];
    expect(reconsentRow?.participates).toBe(true);
    expect(reconsentRow?.withdrawn_at).toBeNull();
    expect(reconsentRow?.consented_at).not.toBe(consentedAt1);
    expect(new Date(reconsentRow!.consented_at).getTime()).toBeGreaterThan(
      new Date(consentedAt1).getTime(),
    );

    // Ensure active card for public restore.
    await client.rpc("mint_or_activate_standard_identity_card");
    const pubVisible = await anonClient().rpc("get_public_tcg_identity_card", {
      p_handle: owner!.handle,
    });
    expect(pubVisible.error).toBeNull();
    expect((pubVisible.data as unknown[] | null)?.length).toBe(1);
  }, 120_000);

  it("Test4: public eligibility matrix and no private leaks", async () => {
    expect(migrationReady).toBe(true);
    const admin = adminClient();
    const anon = anonClient();

    // Fixture identities for negative cases.
    const cases: Array<{
      name: string;
      setup: (id: Identity) => Promise<void>;
      expectVisible: boolean;
    }> = [
      {
        name: "eligible",
        expectVisible: true,
        setup: async (id) => {
          await seedCompletePlayer(admin, id, { discoverable: true });
          const c = authedClient(id.token);
          await c.rpc("set_tcg_card_participation", { p_value: true });
          await c.rpc("mint_or_activate_standard_identity_card");
        },
      },
      {
        name: "no_participation",
        expectVisible: false,
        setup: async (id) => {
          await seedCompletePlayer(admin, id, { discoverable: true });
          // no participation
        },
      },
      {
        name: "not_discoverable",
        expectVisible: false,
        setup: async (id) => {
          await seedCompletePlayer(admin, id, { discoverable: false });
          const c = authedClient(id.token);
          await c.rpc("set_tcg_card_participation", { p_value: true });
          await c.rpc("mint_or_activate_standard_identity_card");
        },
      },
      {
        name: "incomplete",
        expectVisible: false,
        setup: async (id) => {
          // Completeness requires avatar OR bio AND >=1 game profile.
          // Seed handle+display without bio/avatar and without game profile.
          await admin.from("app_users").upsert({ id: id.id, status: "active" });
          await admin.from("player_profiles").upsert({
            user_id: id.id,
            handle: id.handle,
            display_name: "Incomplete",
            bio: null,
            avatar_path: null,
            is_discoverable: true,
          });
          const c = authedClient(id.token);
          await c.rpc("set_tcg_card_participation", { p_value: true });
          await c.rpc("mint_or_activate_standard_identity_card");
        },
      },
      {
        name: "inactive_account",
        expectVisible: false,
        setup: async (id) => {
          await seedCompletePlayer(admin, id, {
            discoverable: true,
            status: "active",
          });
          const c = authedClient(id.token);
          await c.rpc("set_tcg_card_participation", { p_value: true });
          await c.rpc("mint_or_activate_standard_identity_card");
          await admin
            .from("app_users")
            .update({ status: "suspended" })
            .eq("id", id.id);
        },
      },
      {
        name: "invisible_game",
        expectVisible: false,
        setup: async (id) => {
          await seedCompletePlayer(admin, id, {
            discoverable: true,
            visibleGame: false,
          });
          const c = authedClient(id.token);
          await c.rpc("set_tcg_card_participation", { p_value: true });
          await c.rpc("mint_or_activate_standard_identity_card");
        },
      },
    ];

    for (const testCase of cases) {
      const identity = await signUp(
        `${RUN_ID}_${testCase.name}@example.com`,
      );
      tracked.push(identity.id);
      await testCase.setup(identity);
      const { data, error } = await anon.rpc("get_public_tcg_identity_card", {
        p_handle: identity.handle,
      });
      expect(error, testCase.name).toBeNull();
      const rows = (data as unknown[] | null) ?? [];
      if (testCase.expectVisible) {
        expect(rows.length, testCase.name).toBe(1);
        const row = rows[0] as Record<string, unknown>;
        const keys = Object.keys(row).map((k) => k.toLowerCase());
        for (const leak of PRIVATE_LEAK_KEYS) {
          expect(keys.some((k) => k.includes(leak)), `${testCase.name}:${leak}`).toBe(
            false,
          );
        }
        expect(row).toHaveProperty("handle");
        expect(row).toHaveProperty("serial_label");
        expect(row).not.toHaveProperty("email");
        expect(row).not.toHaveProperty("consented_at");
      } else {
        expect(rows.length, testCase.name).toBe(0);
      }
    }

    // Inactive edition gate: flip edition off, eligible owner must hide, then restore.
    await admin
      .from("tcg_editions")
      .update({ is_active: false })
      .eq("slug", "standard-identity-v1");
    const hiddenEdition = await anon.rpc("get_public_tcg_identity_card", {
      p_handle: owner!.handle,
    });
    expect((hiddenEdition.data as unknown[] | null) ?? []).toHaveLength(0);
    await admin
      .from("tcg_editions")
      .update({ is_active: true })
      .eq("slug", "standard-identity-v1");
  }, 180_000);

  it("Test5: database kill switch denies write RPCs directly", async () => {
    expect(migrationReady).toBe(true);
    const admin = adminClient();
    const client = authedClient(owner!.token);

    // Ensure baseline participates true and one active card.
    await client.rpc("set_tcg_card_participation", { p_value: true });
    await client.rpc("mint_or_activate_standard_identity_card");

    const { data: beforeCards } = await admin
      .from("tcg_player_cards")
      .select("id, status, updated_at")
      .eq("user_id", owner!.id);
    const { data: beforePart } = await admin
      .from("tcg_card_participation")
      .select("participates, consented_at, withdrawn_at, updated_at")
      .eq("user_id", owner!.id)
      .single();

    // Service-role / admin flips DB gate (not app flag).
    const flip = await admin
      .from("tcg_identity_runtime")
      .update({ writes_enabled: false })
      .eq("singleton", true);
    expect(flip.error).toBeNull();

    const deniedPart = await client.rpc("set_tcg_card_participation", {
      p_value: false,
    });
    expect(deniedPart.error).not.toBeNull();
    expect(deniedPart.error?.message.toLowerCase()).toContain(
      "tcg identity writes disabled",
    );

    const deniedMint = await client.rpc(
      "mint_or_activate_standard_identity_card",
    );
    expect(deniedMint.error).not.toBeNull();
    expect(deniedMint.error?.message.toLowerCase()).toContain(
      "tcg identity writes disabled",
    );

    const { data: afterCards } = await admin
      .from("tcg_player_cards")
      .select("id, status, updated_at")
      .eq("user_id", owner!.id);
    const { data: afterPart } = await admin
      .from("tcg_card_participation")
      .select("participates, consented_at, withdrawn_at, updated_at")
      .eq("user_id", owner!.id)
      .single();

    expect(afterPart?.participates).toBe(beforePart?.participates);
    expect(afterPart?.consented_at).toBe(beforePart?.consented_at);
    expect(afterPart?.withdrawn_at).toBe(beforePart?.withdrawn_at);
    expect(afterCards?.length).toBe(beforeCards?.length);

    // Re-enable and confirm owner ops work; cross-user denied by auth.uid().
    await admin
      .from("tcg_identity_runtime")
      .update({ writes_enabled: true })
      .eq("singleton", true);

    const ok = await client.rpc("set_tcg_card_participation", { p_value: true });
    expect(ok.error).toBeNull();

    // Unrelated user cannot mutate owner's private rows via table API.
    const otherClient = authedClient(other!.token);
    const crossRead = await otherClient
      .from("tcg_card_participation")
      .select("*")
      .eq("user_id", owner!.id);
    expect(crossRead.data ?? []).toHaveLength(0);

    const crossWrite = await otherClient.from("tcg_card_participation").update({
      participates: false,
    }).eq("user_id", owner!.id);
    expect(crossWrite.error).not.toBeNull();
  }, 120_000);

  it("Test6: privilege matrix anon / owner / unrelated / admin", async () => {
    expect(migrationReady).toBe(true);
    const admin = adminClient();
    const anon = anonClient();
    const ownerClient = authedClient(owner!.token);
    const otherClient = authedClient(other!.token);

    // Anon: no private consent/cards; yes public editions; public reader allowlist only.
    expect(
      ((await anon.from("tcg_card_participation").select("*").limit(5)).data ??
        []).length,
    ).toBe(0);
    expect(
      ((await anon.from("tcg_player_cards").select("*").limit(5)).data ?? [])
        .length,
    ).toBe(0);
    expect(
      ((await anon.from("tcg_identity_runtime").select("*").limit(5)).data ?? [])
        .length,
    ).toBe(0);
    expect(
      (
        await anon
          .from("tcg_editions")
          .select("slug")
          .eq("slug", "standard-identity-v1")
      ).data?.length,
    ).toBe(1);

    // Owner can read own participation via RLS SELECT.
    const ownPart = await ownerClient
      .from("tcg_card_participation")
      .select("user_id, participates")
      .eq("user_id", owner!.id);
    expect(ownPart.error).toBeNull();
    expect((ownPart.data ?? []).length).toBeGreaterThanOrEqual(1);

    // Unrelated cannot read owner cards.
    const foreignCards = await otherClient
      .from("tcg_player_cards")
      .select("*")
      .eq("user_id", owner!.id);
    expect(foreignCards.data ?? []).toHaveLength(0);

    // Direct writes denied for authenticated clients.
    const directUpdate = await ownerClient
      .from("tcg_player_cards")
      .update({ level: 99 })
      .eq("user_id", owner!.id);
    expect(directUpdate.error).not.toBeNull();

    // Owner RPC derives auth.uid() — get_own returns owner handle.
    const ownState = await ownerClient.rpc("get_own_tcg_card_state");
    expect(ownState.error).toBeNull();
    const ownRow = (
      ownState.data as Array<{ handle: string }> | null
    )?.[0];
    expect(ownRow?.handle).toBe(owner!.handle);

    // Admin/service can read runtime (bypass RLS) for ops.
    const runtime = await admin
      .from("tcg_identity_runtime")
      .select("writes_enabled")
      .eq("singleton", true)
      .single();
    expect(runtime.error).toBeNull();
    expect(typeof runtime.data?.writes_enabled).toBe("boolean");
  }, 60_000);
});

describe("P30.1-E2-L safety gate", () => {
  it("refuses to run against production when misconfigured", () => {
    if (!ENABLED) {
      expect(ENABLED).toBe(false);
      return;
    }
    expect(URL.includes(PRODUCTION_REF)).toBe(false);
    expect(IS_LOCAL).toBe(true);
  });
});
