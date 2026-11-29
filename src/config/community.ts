/**
 * Community destinations (Discord verification channel).
 * Never invent a Discord URL — unset means configuration-required UI.
 */

function readDiscordVerificationUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_DISCORD_VERIFICATION_URL;
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return null;
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

/** Configured Discord verification channel URL, or null when not set. */
export const DISCORD_VERIFICATION_CHANNEL_URL: string | null = readDiscordVerificationUrl();

export function hasDiscordVerificationChannel(): boolean {
  return DISCORD_VERIFICATION_CHANNEL_URL !== null;
}
