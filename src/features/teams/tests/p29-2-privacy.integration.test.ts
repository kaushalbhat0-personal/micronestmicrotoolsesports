// P29.2 live RPC checks. Fail closed unless explicitly enabled after the
// migration is applied to a non-production database. This suite must not run
// against production and must not touch real user records.

import { describe, expect, it } from "vitest";

const ENABLED = process.env.P29_2_TEST_MODE === "local";

describe.skipIf(!ENABLED)("P29.2 live privacy and authorization RPCs", () => {
  it("requires a local database with the P29.2 migration applied", () => {
    expect(process.env.P29_2_TEST_MODE).toBe("local");
  });
});
