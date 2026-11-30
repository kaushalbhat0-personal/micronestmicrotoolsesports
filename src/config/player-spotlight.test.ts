import { describe, expect, it } from "vitest";
import {
  SPOTLIGHT_LIMIT,
  SPOTLIGHT_ROTATE_MS,
  wrapSpotlightIndex,
} from "./player-spotlight";

describe("player spotlight config", () => {
  it("keeps a bounded registry page size and stable wrap math", () => {
    expect(SPOTLIGHT_LIMIT).toBeGreaterThanOrEqual(1);
    expect(SPOTLIGHT_LIMIT).toBeLessThanOrEqual(48);
    expect(wrapSpotlightIndex(0, 1, 1)).toBe(0);
    expect(wrapSpotlightIndex(0, 1, 0)).toBe(0);
  });

  it("auto-rotates within 5–7 seconds", () => {
    expect(SPOTLIGHT_ROTATE_MS).toBeGreaterThanOrEqual(5_000);
    expect(SPOTLIGHT_ROTATE_MS).toBeLessThanOrEqual(7_000);
  });
});
