import { describe, expect, it } from "vitest";
import {
  assertNoForbiddenProperties,
  clientEventInputSchema,
  sanitizeEventProperties,
} from "./events";

describe("product analytics event schema", () => {
  it("accepts allowlisted event names and properties", () => {
    const parsed = clientEventInputSchema.parse({
      event_name: "tool_opened",
      properties: { tool_slug: "prize-pool-splitter" },
    });
    expect(parsed.event_name).toBe("tool_opened");
    expect(sanitizeEventProperties("tool_opened", parsed.properties)).toEqual({
      tool_slug: "prize-pool-splitter",
    });
  });

  it("rejects unknown event names", () => {
    expect(
      clientEventInputSchema.safeParse({ event_name: "hacked_event", properties: {} }).success,
    ).toBe(false);
  });

  it("strips non-allowlisted properties", () => {
    expect(
      sanitizeEventProperties("registration_completed", {
        intent: "player",
        email: "x@y.z",
        extra: "nope",
      }),
    ).toEqual({ intent: "player" });
  });

  it("rejects forbidden property keys when asserted", () => {
    expect(() => assertNoForbiddenProperties({ email: "a@b.c" })).toThrow(/Forbidden/);
    expect(() => assertNoForbiddenProperties({ game_user_id: "123" })).toThrow(/Forbidden/);
  });
});
