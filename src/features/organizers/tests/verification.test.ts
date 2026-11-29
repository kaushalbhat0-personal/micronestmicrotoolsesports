// Organiser verification unit tests (AC coverage without live DB).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { ORGANIZER_WRITES_ENABLED } from "@/features/organizers/server/organizer-writer";
import { ORGANIZER_SELF_CREATE_ENABLED } from "@/features/organizers/domain/organizer";
import { canRoleTransition, canTouchVerification } from "@/features/organizers/domain/permissions";
import {
  ORGANIZER_VERIFICATION_ENABLED,
  OrganizerVerificationDuplicateError,
  OrganizerVerificationForbiddenError,
  OrganizerVerificationValidationError,
  canRequestVerification,
  isRetryableTrustState,
  verificationUxLabel,
} from "@/features/organizers/domain/verification";
import { showTeamWorkspace } from "@/features/account-identity/domain/capabilities";
import {
  decideOrganizerVerification,
  getOrganizerVerificationStatus,
  listPendingOrganizerVerifications,
  requestOrganizerVerification,
} from "@/features/organizers/server/organizer-verification";

const MIG = readFileSync(
  path.join(process.cwd(), "supabase/migrations/20261130100001_organiser_verification_discord.sql"),
  "utf8",
);

vi.mock("@/features/organizers/server/organizer-context", () => ({
  resolveOrganizerContext: vi.fn(async (_client: unknown, organizerId: string) => {
    if (organizerId === "11111111-1111-4111-8111-111111111111") {
      return {
        userId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        organizerId,
        slug: "nova-events",
        name: "Nova Events",
        role: "owner",
      };
    }
    if (organizerId === "22222222-2222-4222-8222-222222222222") {
      return {
        userId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        organizerId,
        slug: "other",
        name: "Other",
        role: "editor",
      };
    }
    return null;
  }),
}));

const { MockForbiddenSuperAdminError } = vi.hoisted(() => {
  class MockForbiddenSuperAdminError extends Error {
    constructor() {
      super("forbidden");
      this.name = "ForbiddenSuperAdminError";
    }
  }
  return { MockForbiddenSuperAdminError };
});

vi.mock("@/lib/auth/require-super-admin", () => ({
  ForbiddenSuperAdminError: MockForbiddenSuperAdminError,
  UnauthenticatedError: class UnauthenticatedError extends Error {
    constructor() {
      super("unauthenticated");
      this.name = "UnauthenticatedError";
    }
  },
  requireSuperAdmin: vi.fn(async (client: { __isAdmin?: boolean }) => {
    if (!client.__isAdmin) {
      throw new MockForbiddenSuperAdminError();
    }
  }),
}));

function fakeClient(options: {
  userId?: string | null;
  isAdmin?: boolean;
  rpcImpl?: (fn: string, args?: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
}) {
  return {
    __isAdmin: options.isAdmin === true,
    auth: {
      getUser: async () => ({
        data: {
          user:
            options.userId === null || options.userId === undefined
              ? null
              : { id: options.userId },
        },
      }),
    },
    rpc: options.rpcImpl ?? (async () => ({ data: null, error: { message: "unexpected" } })),
  };
}

describe("organiser verification domain", () => {
  it("enables narrow verification without tournament writes", async () => {
    expect(ORGANIZER_VERIFICATION_ENABLED).toBe(true);
    expect(ORGANIZER_WRITES_ENABLED).toBe(false);
    expect(ORGANIZER_SELF_CREATE_ENABLED).toBe(true);
    // Role may request publish transition but domain keeps it disabled.
    expect(canRoleTransition("moderator", "submitted", "published")).toBe(true);
    const { findTransition } = await import("@/features/organizers/domain/permissions");
    expect(findTransition("submitted", "published")?.disabledReason).not.toBeNull();
  });

  it("allows owner/admin to request; never self-approve via canTouchVerification", () => {
    expect(canRequestVerification("owner")).toBe(true);
    expect(canRequestVerification("admin")).toBe(true);
    expect(canRequestVerification("editor")).toBe(false);
    expect(canTouchVerification("owner")).toBe(false);
    expect(canTouchVerification("moderator")).toBe(false);
  });

  it("maps UX labels and retryable states", () => {
    expect(verificationUxLabel("not_submitted")).toBe("Unverified");
    expect(verificationUxLabel("submitted")).toBe("Pending Review");
    expect(verificationUxLabel("confirmed")).toBe("Verified");
    expect(verificationUxLabel("rejected")).toBe("Rejected");
    expect(verificationUxLabel("revoked")).toBe("Revoked");
    expect(isRetryableTrustState("rejected")).toBe(true);
    expect(isRetryableTrustState("confirmed")).toBe(false);
  });

  it("keeps P0-5 team workspace rules for organiser-only accounts", () => {
    expect(
      showTeamWorkspace({
        hasPlayerProfile: false,
        hasOrganiserMembership: true,
        managedTeamCount: 0,
        managedOrganiserCount: 1,
      }),
    ).toBe(false);
  });
});

describe("organiser verification migration (static security)", () => {
  it("defines unique public_reference, pending uniqueness, and single confirmed case", () => {
    expect(MIG).toContain("public_reference");
    expect(MIG).toContain("verification_cases_public_reference_uidx");
    expect(MIG).toContain("verification_cases_confirmed_organizer_uidx");
    expect(MIG).toContain("request_organizer_verification");
    expect(MIG).toContain("decide_organizer_verification");
    expect(MIG).toContain("organizer_verification_decisions");
    expect(MIG).toContain("cannot review own case");
    expect(MIG).toContain("reason required");
    expect(MIG).toContain("duplicate pending verification");
  });

  it("hardens SECURITY DEFINER with empty search_path and qualified objects", () => {
    expect(MIG).toMatch(/request_organizer_verification[\s\S]*set search_path = ''/);
    expect(MIG).toMatch(/decide_organizer_verification[\s\S]*set search_path = ''/);
    expect(MIG).toMatch(/get_organizer_verification_status[\s\S]*set search_path = ''/);
    expect(MIG).toMatch(/list_pending_organizer_verifications[\s\S]*set search_path = ''/);
    expect(MIG).toContain("extensions.gen_random_bytes");
    expect(MIG).toContain("public.resolve_verification_actor_id()");
    expect(MIG).not.toMatch(/set search_path = public/);
  });

  it("revokes DML and anon execute; grants execute only to authenticated", () => {
    expect(MIG).toContain("alter table public.verification_cases enable row level security");
    expect(MIG).toContain("revoke all on table public.verification_cases from anon");
    expect(MIG).toContain("revoke all on table public.verification_cases from authenticated");
    expect(MIG).toContain("grant select on table public.verification_cases to authenticated");
    expect(MIG).toContain('create policy "verification_cases member select"');
    expect(MIG).toMatch(/revoke all on function public\.request_organizer_verification\(uuid\) from anon/);
    expect(MIG).toMatch(/revoke all on function public\.decide_organizer_verification\(uuid, text, text, text\) from anon/);
    expect(MIG).toMatch(/grant execute on function public\.request_organizer_verification\(uuid\) to authenticated/);
  });

  it("attaches trust-guard trigger for insert or update on organizers", () => {
    expect(MIG).toContain("create trigger trg_organizers_trust_guard");
    expect(MIG).toContain("before insert or update on public.organizers");
    expect(MIG).toContain("execute function public.prevent_unprivileged_trust_change()");
    expect(MIG).toContain("organizers.trust_state changes require moderator authority");
    expect(MIG).toContain("retryable states → submitted");
  });

  it("resolves actor via active app_users and enforces revoke integrity", () => {
    expect(MIG).toContain("resolve_verification_actor_id");
    expect(MIG).toContain("app user required");
    expect(MIG).toContain("stale verification case");
    expect(MIG).toContain("case is not the active confirmed verification");
    expect(MIG).toContain("organiser is not currently verified");
    expect(MIG).toContain("concurrent decision conflict");
    expect(MIG).toContain("for update");
  });

  it("keeps writes via DEFINER and does not enable tournament publishing", () => {
    expect(MIG).toContain("security definer");
    expect(MIG).not.toMatch(/ORGANIZER_WRITES_ENABLED\s*=\s*true/i);
    expect(MIG).not.toMatch(/create policy.*tournament/i);
    expect(MIG).toContain("Does not enable tournament publishing");
  });
});

describe("organiser verification server gates", () => {
  it("owner can request verification", async () => {
    const client = fakeClient({
      userId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      rpcImpl: async (fn) => {
        if (fn === "request_organizer_verification") {
          return {
            data: [
              {
                case_id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
                public_reference: "FRAGIX-OV-abc123",
                status: "submitted",
                submitted_at: "2026-11-30T00:00:00Z",
              },
            ],
            error: null,
          };
        }
        return { data: null, error: { message: `unexpected ${fn}` } };
      },
    });
    const result = await requestOrganizerVerification(
      client as never,
      "11111111-1111-4111-8111-111111111111",
    );
    expect(result.publicReference).toBe("FRAGIX-OV-abc123");
  });

  it("unauthorized users cannot request for another organiser", async () => {
    const client = fakeClient({
      userId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      rpcImpl: async () => ({ data: null, error: null }),
    });
    await expect(
      requestOrganizerVerification(client as never, "33333333-3333-4333-8333-333333333333"),
    ).rejects.toBeInstanceOf(OrganizerVerificationForbiddenError);
  });

  it("editor cannot request verification", async () => {
    const client = fakeClient({
      userId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    });
    await expect(
      requestOrganizerVerification(client as never, "22222222-2222-4222-8222-222222222222"),
    ).rejects.toBeInstanceOf(OrganizerVerificationForbiddenError);
  });

  it("duplicate pending requests are prevented", async () => {
    const client = fakeClient({
      userId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      rpcImpl: async () => ({
        data: null,
        error: { message: "duplicate pending verification" },
      }),
    });
    await expect(
      requestOrganizerVerification(client as never, "11111111-1111-4111-8111-111111111111"),
    ).rejects.toBeInstanceOf(OrganizerVerificationDuplicateError);
  });

  it("request reference is unique (returned from RPC)", async () => {
    const refs = new Set<string>();
    for (let i = 0; i < 3; i += 1) {
      const client = fakeClient({
        userId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        rpcImpl: async () => ({
          data: [
            {
              case_id: `cccccccc-cccc-4ccc-8ccc-ccccccccccc${i}`,
              public_reference: `FRAGIX-OV-unique${i}`,
              status: "submitted",
            },
          ],
          error: null,
        }),
      });
      const result = await requestOrganizerVerification(
        client as never,
        "11111111-1111-4111-8111-111111111111",
      );
      refs.add(result.publicReference);
    }
    expect(refs.size).toBe(3);
  });

  it("organiser cannot approve their own request (RPC self-review ban)", async () => {
    const client = fakeClient({
      userId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      isAdmin: true,
      rpcImpl: async () => ({
        data: null,
        error: { message: "cannot review own case" },
      }),
    });
    await expect(
      decideOrganizerVerification(client as never, {
        caseId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        decision: "approve",
        reason: "Looks legitimate enough for approval.",
      }),
    ).rejects.toBeInstanceOf(OrganizerVerificationForbiddenError);
  });

  it("non-admin users cannot access the review queue", async () => {
    const client = fakeClient({
      userId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      isAdmin: false,
    });
    await expect(listPendingOrganizerVerifications(client as never)).rejects.toThrow();
  });

  it("super admin can approve", async () => {
    const client = fakeClient({
      userId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      isAdmin: true,
      rpcImpl: async (fn) => {
        if (fn === "decide_organizer_verification") {
          return { data: { id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc" }, error: null };
        }
        return { data: null, error: { message: `unexpected ${fn}` } };
      },
    });
    await expect(
      decideOrganizerVerification(client as never, {
        caseId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        decision: "approve",
        reason: "Evidence verified in Discord.",
      }),
    ).resolves.toBeUndefined();
  });

  it("super admin can reject only with a reason", async () => {
    const client = fakeClient({
      userId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      isAdmin: true,
      rpcImpl: async () => ({ data: null, error: null }),
    });
    await expect(
      decideOrganizerVerification(client as never, {
        caseId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        decision: "reject",
      }),
    ).rejects.toBeInstanceOf(OrganizerVerificationValidationError);

    await expect(
      decideOrganizerVerification(client as never, {
        caseId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        decision: "reject",
        reason: "Insufficient evidence provided.",
      }),
    ).resolves.toBeUndefined();
  });

  it("super admin can revoke only with a reason", async () => {
    const client = fakeClient({
      userId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      isAdmin: true,
      rpcImpl: async () => ({ data: null, error: null }),
    });
    await expect(
      decideOrganizerVerification(client as never, {
        caseId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        decision: "revoke",
        reason: "ab",
      }),
    ).rejects.toBeInstanceOf(OrganizerVerificationValidationError);

    await expect(
      decideOrganizerVerification(client as never, {
        caseId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        decision: "revoke",
        reason: "Impersonation confirmed after review.",
      }),
    ).resolves.toBeUndefined();
  });

  it("rejects revocation of an old case while another case is currently confirmed", async () => {
    const client = fakeClient({
      userId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      isAdmin: true,
      rpcImpl: async () => ({
        data: null,
        error: { message: "stale verification case" },
      }),
    });
    await expect(
      decideOrganizerVerification(client as never, {
        caseId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
        decision: "revoke",
        reason: "Attempting to revoke a superseded case.",
      }),
    ).rejects.toBeInstanceOf(OrganizerVerificationValidationError);
  });

  it("rejects concurrent decisions against the same case", async () => {
    const client = fakeClient({
      userId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      isAdmin: true,
      rpcImpl: async () => ({
        data: null,
        error: { message: "concurrent decision conflict" },
      }),
    });
    await expect(
      decideOrganizerVerification(client as never, {
        caseId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        decision: "approve",
        reason: "Evidence verified in Discord.",
      }),
    ).rejects.toThrow(/already decided|retry/i);
  });

  it("historical decisions remain available via list RPC shape", async () => {
    expect(MIG).toContain("list_organizer_verification_decisions");
    expect(MIG).toContain("append-only");
  });

  it("organiser cannot access another organiser verification details", async () => {
    const client = fakeClient({
      userId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      rpcImpl: async () => ({
        data: null,
        error: { message: "forbidden" },
      }),
    });
    await expect(
      getOrganizerVerificationStatus(client as never, "11111111-1111-4111-8111-111111111111"),
    ).rejects.toBeInstanceOf(OrganizerVerificationForbiddenError);
  });

  it("does not grant tournament publishing permissions", () => {
    expect(ORGANIZER_WRITES_ENABLED).toBe(false);
    expect(MIG).toContain("does not grant tournament publish rights");
  });
});
