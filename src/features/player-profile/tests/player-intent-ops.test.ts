// P29.3-B intent writer unit tests (mocked Supabase client).
// Lane: pure unit. Live RLS/RPC semantics require the migration applied.

import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import {
  SuspendedError,
  UnauthenticatedError,
} from "../domain/app-user";
import {
  ProfileNotFoundError,
  ProfileOperationError,
  ProfileValidationError,
} from "../domain/player-profile";
import { setPlayerIntent } from "../server/player-intent";

const SESSION_USER_ID = "11111111-1111-4111-8111-111111111111";

const INTENT_ROW = {
  user_id: SESSION_USER_ID,
  player_kind: "competitive",
  team_situation: "looking",
  intent_updated_at: "2026-12-14T00:00:00.000Z",
};

interface FakeOpts {
  sessionUserId?: string | null;
  sessionError?: boolean;
  ensureStatus?: string;
  intentRpc?: { data: unknown; error: unknown };
  onRpc?: (fn: string, args: unknown) => void;
}

function fakeClient(opts: FakeOpts = {}): { client: SupabaseClient } {
  const sessionUserId =
    opts.sessionUserId === undefined ? SESSION_USER_ID : opts.sessionUserId;
  const rpc = vi.fn(async (fn: string, args?: unknown) => {
    opts.onRpc?.(fn, args);
    if (fn === "ensure_app_user") {
      return {
        data: [{ id: sessionUserId, status: opts.ensureStatus ?? "active" }],
        error: null,
      };
    }
    if (fn === "set_player_intent") {
      if (opts.intentRpc !== undefined) {
        return opts.intentRpc;
      }
      return { data: [{ ...INTENT_ROW }], error: null };
    }
    return { data: null, error: { message: "unknown function", code: "42883" } };
  });
  const client = {
    auth: {
      getUser: vi.fn(async () => {
        if (opts.sessionError) {
          return { data: { user: null }, error: { message: "auth error" } };
        }
        if (sessionUserId === null) {
          return { data: { user: null }, error: null };
        }
        return { data: { user: { id: sessionUserId } }, error: null };
      }),
    },
    rpc,
  } as unknown as SupabaseClient;
  return { client };
}

describe("setPlayerIntent", () => {
  it("rejects unauthenticated callers", async () => {
    const { client } = fakeClient({ sessionUserId: null });
    await expect(
      setPlayerIntent(client, {
        player_kind: "casual",
        team_situation: "solo",
      }),
    ).rejects.toBeInstanceOf(UnauthenticatedError);
  });

  it("rejects invalid enum values at the schema boundary", async () => {
    const { client } = fakeClient();
    await expect(
      setPlayerIntent(client, {
        player_kind: "pro",
        team_situation: "solo",
      }),
    ).rejects.toBeInstanceOf(ProfileValidationError);
  });

  it("rejects unknown keys (mass assignment)", async () => {
    const { client } = fakeClient();
    await expect(
      setPlayerIntent(client, {
        player_kind: "casual",
        team_situation: "solo",
        user_id: "other",
      }),
    ).rejects.toBeInstanceOf(ProfileValidationError);
  });

  it("calls set_player_intent with session-bound args (no target user id)", async () => {
    const calls: Array<{ fn: string; args: unknown }> = [];
    const { client } = fakeClient({
      onRpc: (fn, args) => {
        calls.push({ fn, args });
      },
    });
    const result = await setPlayerIntent(client, {
      player_kind: "aspiring",
      team_situation: "has_team",
    });
    const intentCall = calls.find((c) => c.fn === "set_player_intent");
    expect(intentCall).toBeDefined();
    expect(intentCall?.args).toEqual({
      p_player_kind: "aspiring",
      p_team_situation: "has_team",
    });
    expect(JSON.stringify(intentCall?.args)).not.toContain("user_id");
    expect(result.player_kind).toBe("competitive");
    expect(result.team_situation).toBe("looking");
  });

  it("permits clearing intent to null", async () => {
    const calls: Array<{ fn: string; args: unknown }> = [];
    const { client } = fakeClient({
      intentRpc: {
        data: [
          {
            user_id: SESSION_USER_ID,
            player_kind: null,
            team_situation: null,
            intent_updated_at: "2026-12-14T01:00:00.000Z",
          },
        ],
        error: null,
      },
      onRpc: (fn, args) => {
        calls.push({ fn, args });
      },
    });
    const result = await setPlayerIntent(client, {
      player_kind: null,
      team_situation: null,
    });
    const intentCall = calls.find((c) => c.fn === "set_player_intent");
    expect(intentCall?.args).toEqual({
      p_player_kind: null,
      p_team_situation: null,
    });
    expect(result.player_kind).toBeNull();
    expect(result.team_situation).toBeNull();
    expect(result.intent_updated_at).toBe("2026-12-14T01:00:00.000Z");
  });

  it("maps suspended / inactive accounts", async () => {
    const { client } = fakeClient({
      intentRpc: {
        data: null,
        error: { code: "28000", message: "account not active" },
      },
    });
    await expect(
      setPlayerIntent(client, { player_kind: "casual", team_situation: "solo" }),
    ).rejects.toBeInstanceOf(SuspendedError);
  });

  it("maps missing profile", async () => {
    const { client } = fakeClient({
      intentRpc: {
        data: null,
        error: { code: "02000", message: "profile not found" },
      },
    });
    await expect(
      setPlayerIntent(client, { player_kind: "casual", team_situation: "solo" }),
    ).rejects.toBeInstanceOf(ProfileNotFoundError);
  });

  it("fails closed when RPC returns another user's row", async () => {
    const { client } = fakeClient({
      intentRpc: {
        data: [{ ...INTENT_ROW, user_id: "22222222-2222-4222-8222-222222222222" }],
        error: null,
      },
    });
    await expect(
      setPlayerIntent(client, {
        player_kind: "competitive",
        team_situation: "looking",
      }),
    ).rejects.toBeInstanceOf(ProfileOperationError);
  });
});
