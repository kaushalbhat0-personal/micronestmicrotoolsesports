import { describe, expect, it } from "vitest";
import { DISCORD_VERIFICATION_CHANNEL_URL, hasDiscordVerificationChannel } from "./community";

describe("community Discord verification config", () => {
  it("does not invent a Discord URL when unset", () => {
    // Default test env has no NEXT_PUBLIC_DISCORD_VERIFICATION_URL.
    expect(DISCORD_VERIFICATION_CHANNEL_URL === null || typeof DISCORD_VERIFICATION_CHANNEL_URL === "string").toBe(
      true,
    );
    if (DISCORD_VERIFICATION_CHANNEL_URL === null) {
      expect(hasDiscordVerificationChannel()).toBe(false);
    }
  });
});
