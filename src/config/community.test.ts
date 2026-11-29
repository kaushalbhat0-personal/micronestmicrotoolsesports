import { describe, expect, it } from "vitest";
import { DISCORD_VERIFICATION_CHANNEL_URL, hasDiscordVerificationChannel } from "./community";

describe("community Discord verification config", () => {
  it("does not invent a Discord URL when unset", () => {
    expect(DISCORD_VERIFICATION_CHANNEL_URL === null || typeof DISCORD_VERIFICATION_CHANNEL_URL === "string").toBe(
      true,
    );
    if (DISCORD_VERIFICATION_CHANNEL_URL === null) {
      expect(hasDiscordVerificationChannel()).toBe(false);
    }
  });

  it("accepts the official FRAGIX Discord invite when configured", () => {
    if (DISCORD_VERIFICATION_CHANNEL_URL === null) {
      expect(hasDiscordVerificationChannel()).toBe(false);
      return;
    }
    expect(hasDiscordVerificationChannel()).toBe(true);
    expect(DISCORD_VERIFICATION_CHANNEL_URL).toBe("https://discord.gg/tvmuFTTER6");
    expect(DISCORD_VERIFICATION_CHANNEL_URL.startsWith("https://discord.gg/")).toBe(true);
  });
});
