import { beforeEach, describe, expect, it, vi } from "vitest";

const readCookies = vi.fn();
const createAdminClient = vi.fn();

vi.mock("./consent-cookies", () => ({
  readAnalyticsConsentFromCookies: (...args: unknown[]) => readCookies(...args),
  isUuid: (value: string | null | undefined) =>
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value),
}));

vi.mock("@/server/supabase-admin", () => ({
  createAdminClient: (...args: unknown[]) => createAdminClient(...args),
}));

describe("recordProductEvent consent gate", () => {
  beforeEach(() => {
    readCookies.mockReset();
    createAdminClient.mockReset();
  });

  it("blocks collection when consent is unknown", async () => {
    readCookies.mockResolvedValue({ status: "unknown", anonId: null, sessionId: null });
    const { recordProductEvent } = await import("./record-event");
    const result = await recordProductEvent({ eventName: "tool_opened" });
    expect(result).toEqual({ ok: false, reason: "no_consent" });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("blocks collection when consent is declined", async () => {
    readCookies.mockResolvedValue({ status: "declined", anonId: null, sessionId: null });
    const { recordProductEvent } = await import("./record-event");
    const result = await recordProductEvent({ eventName: "registration_completed" });
    expect(result).toEqual({ ok: false, reason: "no_consent" });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("rejects payloads that include forbidden private fields", async () => {
    readCookies.mockResolvedValue({
      status: "accepted",
      anonId: "11111111-1111-4111-8111-111111111111",
      sessionId: "22222222-2222-4222-8222-222222222222",
    });
    const { recordProductEvent } = await import("./record-event");
    const result = await recordProductEvent({
      eventName: "tournament_directory_viewed",
      properties: { email: "should-reject@example.com" },
    });
    expect(result).toEqual({ ok: false, reason: "invalid" });
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("records when consent accepted with anon id", async () => {
    readCookies.mockResolvedValue({
      status: "accepted",
      anonId: "11111111-1111-4111-8111-111111111111",
      sessionId: "22222222-2222-4222-8222-222222222222",
    });
    const rpc = vi.fn(async (name: string) => {
      if (name === "assert_analytics_rate_limit") {
        return { error: null };
      }
      return { data: "33333333-3333-4333-8333-333333333333", error: null };
    });
    createAdminClient.mockReturnValue({ rpc });
    const { recordProductEvent } = await import("./record-event");
    const result = await recordProductEvent({
      eventName: "tool_opened",
      properties: { tool_slug: "prize-pool-splitter" },
    });
    expect(result.ok).toBe(true);
    expect(rpc).toHaveBeenCalledWith(
      "record_analytics_event",
      expect.objectContaining({
        p_event_name: "tool_opened",
        p_properties: { tool_slug: "prize-pool-splitter" },
        p_actor_user_id: null,
        p_anon_id: "11111111-1111-4111-8111-111111111111",
      }),
    );
  });
});
