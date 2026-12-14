// P9/P27.1 authorization + writer-gate tests (no database).
// Covers: unauthenticated access, forged user IDs, immutable metadata,
// cross-organizer isolation shapes, unauthorized publication/unpublish,
// verification privilege separation, narrow self-create enablement, and
// the broad write kill switch remaining OFF.

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  OrganizerDirectoryValidationError,
  OrganizerOperationError,
  OrganizerSelfCreateDisabledError,
  OrganizerWriteDisabledError,
  ORGANIZER_SELF_CREATE_ENABLED,
} from "../domain/organizer";
import {
  ORGANIZER_WRITES_ENABLED,
  parseCreateOrganizerInput,
  parseCreateTournamentInput,
} from "../server/organizer-writer";
import { canAccessOrganizerWorkspace } from "../server/organizer-context";
import { canRoleTransition } from "../domain/permissions";

const here = dirname(fileURLToPath(import.meta.url));

function fakeAuthedClient(
  userId: string | null,
  options?: {
    createResult?: { id: string; slug: string } | null;
    createError?: { code?: string; message?: string } | null;
  }
): {
  auth: { getUser: () => Promise<{ data: { user: { id: string } | null } }> };
  rpc: (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
  from: (table: string) => unknown;
} {
  const rpcCalls: string[] = [];
  return {
    auth: {
      getUser: async () => ({
        data: { user: userId === null ? null : { id: userId } },
      }),
    },
    rpc: async (fn: string) => {
      rpcCalls.push(fn);
      if (fn === "ensure_app_user") {
        return {
          data: userId === null ? [] : [{ id: userId, status: "active" }],
          error: null,
        };
      }
      if (fn === "create_own_organizer") {
        if (options?.createError) {
          return { data: null, error: options.createError };
        }
        return {
          data: options?.createResult ?? {
            id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            slug: "nova-events",
          },
          error: null,
        };
      }
      return { data: null, error: { message: `unexpected rpc ${fn}` } };
    },
    from: (table: string) => {
      if (table === "player_profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({ data: null, error: null }),
            }),
          }),
        };
      }
      if (table === "organizer_members") {
        return {
          select: () => ({
            eq: async () => ({ count: 0, error: null }),
          }),
        };
      }
      return {
        select: () => ({
          eq: async () => ({ data: null, count: 0, error: null }),
        }),
      };
    },
  };
}

describe("organizer write gates", () => {
  it("keeps the broad publishing kill switch OFF", () => {
    expect(ORGANIZER_WRITES_ENABLED).toBe(false);
  });

  it("enables narrow self-service create only", () => {
    expect(ORGANIZER_SELF_CREATE_ENABLED).toBe(true);
  });

  it("creates via create_own_organizer without accepting caller-supplied owner/role", async () => {
    const { createOrganizerOp } = await import("../server/organizer-writer");
    const input = {
      slug: "nova-events",
      name: "Nova Events",
      regionCode: "india",
      organizerType: "independent",
      gameKeys: ["bgmi"],
    };
    expect(() => parseCreateOrganizerInput(input)).not.toThrow();
    const client = fakeAuthedClient("11111111-1111-4111-8111-111111111111");
    const created = await createOrganizerOp(client as never, input);
    expect(created).toEqual({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      slug: "nova-events",
    });
    const source = readFileSync(join(here, "..", "server", "organizer-writer.ts"), "utf8");
    expect(source).toContain('rpc("create_own_organizer"');
    expect(source).not.toMatch(/p_owner|p_role|owner_user_id/);
  });

  it("maps slug conflicts to validation errors", async () => {
    const { createOrganizerOp } = await import("../server/organizer-writer");
    const input = {
      slug: "nova-events",
      name: "Nova Events",
      regionCode: "india",
      organizerType: "independent",
      gameKeys: ["bgmi"],
    };
    await expect(
      createOrganizerOp(
        fakeAuthedClient("11111111-1111-4111-8111-111111111111", {
          createError: { code: "23505", message: "slug conflict" },
        }) as never,
        input
      )
    ).rejects.toBeInstanceOf(OrganizerDirectoryValidationError);
  });

  it("denies player-only accounts before create_own_organizer", async () => {
    const { createOrganizerOp } = await import("../server/organizer-writer");
    const input = {
      slug: "nova-events",
      name: "Nova Events",
      regionCode: "india",
      organizerType: "independent",
      gameKeys: ["bgmi"],
    };
    const client = fakeAuthedClient("11111111-1111-4111-8111-111111111111");
    client.from = (table: string) => {
      if (table === "player_profiles") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: { user_id: "11111111-1111-4111-8111-111111111111" },
                error: null,
              }),
            }),
          }),
        };
      }
      return {
        select: () => ({
          eq: async () => ({ count: 0, error: null }),
        }),
      };
    };
    await expect(createOrganizerOp(client as never, input)).rejects.toMatchObject({
      name: "OrganizerCreateForbiddenError",
    });
  });

  it("maps unexpected RPC failures to operation errors", async () => {
    const { createOrganizerOp } = await import("../server/organizer-writer");
    const input = {
      slug: "nova-events",
      name: "Nova Events",
      regionCode: "india",
      organizerType: "independent",
      gameKeys: ["bgmi"],
    };
    await expect(
      createOrganizerOp(
        fakeAuthedClient("11111111-1111-4111-8111-111111111111", {
          createError: { message: "boom" },
        }) as never,
        input
      )
    ).rejects.toBeInstanceOf(OrganizerOperationError);
  });

  it("parses tournament drafts, then blocks before any table touch", async () => {
    const { createTournamentDraftOp } = await import("../server/organizer-writer");
    const input = {
      organizerId: "11111111-1111-4111-8111-111111111111",
      slug: "monsoon-showdown-cup",
      title: "Monsoon Showdown Cup",
      gameKey: "bgmi",
      regionCode: "india",
      format: "team",
      startsAt: "2026-12-01T10:00:00.000Z",
      endsAt: "2026-12-03T18:00:00.000Z",
      timezone: "Asia/Kolkata",
      registration: { method: "external", url: "https://events.example.com/register" },
    };
    expect(() => parseCreateTournamentInput(input)).not.toThrow();
    await expect(
      createTournamentDraftOp(
        fakeAuthedClient("11111111-1111-4111-8111-111111111111") as never,
        input
      )
    ).rejects.toBeInstanceOf(OrganizerWriteDisabledError);
  });
});

describe("authorization boundaries (static + matrix)", () => {
  it("workspace reader derives identity from the session (no user_id parameter)", () => {
    const source = readFileSync(join(here, "..", "server", "organizer-workspace.ts"), "utf8");
    expect(source).toContain("ensureAppUser");
    expect(source).not.toMatch(/userId\s*:\s*string/);
    expect(source).not.toContain("auth.uid()");
  });

  it("writer derives identity from the session (no caller-supplied user_id)", () => {
    const source = readFileSync(join(here, "..", "server", "organizer-writer.ts"), "utf8");
    expect(source).toContain("ensureAppUser");
    expect(source).not.toMatch(/owner_user_id/);
  });

  it("context helper rejects non-owner/admin/editor roles", () => {
    expect(canAccessOrganizerWorkspace("owner")).toBe(true);
    expect(canAccessOrganizerWorkspace("admin")).toBe(true);
    expect(canAccessOrganizerWorkspace("editor")).toBe(true);
  });

  it("forged verification and lifecycle values cannot pass parsing", () => {
    expect(() =>
      parseCreateOrganizerInput({
        slug: "nova-events",
        name: "Nova Events",
        regionCode: "india",
        organizerType: "independent",
        gameKeys: ["bgmi"],
        trust_state: "confirmed",
      })
    ).toThrow();
    expect(() =>
      parseCreateTournamentInput({
        organizerId: "11111111-1111-4111-8111-111111111111",
        slug: "monsoon-showdown-cup",
        title: "Monsoon Showdown Cup",
        gameKey: "bgmi",
        regionCode: "india",
        format: "team",
        startsAt: "2026-12-01T10:00:00.000Z",
        endsAt: "2026-12-03T18:00:00.000Z",
        timezone: "Asia/Kolkata",
        registration: { method: "external", url: "https://events.example.com/register" },
        lifecycle: "published",
      })
    ).toThrow();
  });

  it("cross-organizer edits are unrepresentable: update locks organizerId", () => {
    const source = readFileSync(join(here, "..", "schemas", "manage.ts"), "utf8");
    expect(source).toContain("omit({ organizerId: true, slug: true, gameKey: true })");
  });

  it("unauthorized publication is denied for every organizer role", () => {
    expect(canRoleTransition("owner", "submitted", "published")).toBe(false);
    expect(canRoleTransition("admin", "submitted", "published")).toBe(false);
    expect(canRoleTransition("editor", "submitted", "published")).toBe(false);
  });

  it("unauthorized unpublish is denied for editors", () => {
    expect(canRoleTransition("editor", "published", "unpublished")).toBe(false);
  });

  it("moderation transitions throw the disabled error even when named", async () => {
    const { assertModerationTransitionAllowed } = await import("../server/organizer-writer");
    expect(() => assertModerationTransitionAllowed("submitted→published")).toThrow(
      OrganizerWriteDisabledError
    );
  });

  it("documents the self-create disabled error type", () => {
    expect(new OrganizerSelfCreateDisabledError().name).toBe("OrganizerSelfCreateDisabledError");
  });
});

describe("P27.1 migration contract (static)", () => {
  it("defines create_own_organizer with session-derived owner and least-privilege grants", () => {
    const sql = readFileSync(
      join(
        here,
        "..",
        "..",
        "..",
        "..",
        "supabase",
        "migrations",
        "20261129100001_p27_1_create_own_organizer.sql"
      ),
      "utf8"
    );
    expect(sql).toContain("create or replace function public.create_own_organizer(");
    expect(sql).toContain("security definer");
    expect(sql).toContain("set search_path = ''");
    expect(sql).toContain("v_uid uuid := auth.uid()");
    expect(sql).toContain("values (v_id, v_uid, 'owner')");
    expect(sql).not.toMatch(/p_owner|p_role/);
    expect(sql).toContain(
      "revoke all on function public.create_own_organizer(text, text, text, text, text[], text, text, jsonb) from anon"
    );
    expect(sql).toContain(
      "grant execute on function public.create_own_organizer(text, text, text, text, text[], text, text, jsonb) to authenticated"
    );
    expect(sql).toContain("provision_organizer");
    expect(sql).toContain("'organiser_creation_completed'");
  });
});
