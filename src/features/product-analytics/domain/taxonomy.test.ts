import { describe, expect, it } from "vitest";
import {
  ANALYTICS_EVENT_NAMES,
  EVENT_PROPERTY_ALLOWLIST,
  FORBIDDEN_PROPERTY_KEYS,
} from "./taxonomy";

describe("analytics taxonomy integrity", () => {
  it("has allowlist entries for every event name", () => {
    for (const name of ANALYTICS_EVENT_NAMES) {
      expect(EVENT_PROPERTY_ALLOWLIST[name]).toBeDefined();
    }
  });

  it("keeps sensitive keys in the forbidden list", () => {
    expect(FORBIDDEN_PROPERTY_KEYS).toEqual(
      expect.arrayContaining([
        "email",
        "handle",
        "game_user_id",
        "evidence",
        "ip",
        "user_agent",
        "fingerprint",
      ]),
    );
  });
});
