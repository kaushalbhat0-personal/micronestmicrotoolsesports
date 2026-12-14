/**
 * Documents XOR / uniqueness contracts expected of P30.2-B SQL.
 * Runtime DB enforcement is covered by the migration draft + future local apply.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const MIG = readFileSync(
  path.join(
    process.cwd(),
    "supabase/migrations/20261215000001_p30_2_b_collectible_subjects.sql",
  ),
  "utf8",
);

describe("P30.2-B XOR and duplicate identity constraints", () => {
  it("enforces community XOR historical ownership", () => {
    expect(MIG).toMatch(
      /kind = 'community' and user_id is not null and historical_player_id is null/,
    );
    expect(MIG).toMatch(
      /kind = 'historical' and historical_player_id is not null and user_id is null/,
    );
  });

  it("prevents duplicate community subjects per user", () => {
    expect(MIG).toContain("collectible_subjects_user_uidx");
    expect(MIG).toMatch(
      /unique index if not exists collectible_subjects_user_uidx[\s\S]*where user_id is not null/,
    );
  });

  it("prevents duplicate historical subject linkage", () => {
    expect(MIG).toContain("collectible_subjects_historical_uidx");
    expect(MIG).toMatch(
      /unique index if not exists collectible_subjects_historical_uidx[\s\S]*where historical_player_id is not null/,
    );
  });

  it("uses normalized name matching for duplicate review without fuzzy merge", () => {
    expect(MIG).toContain("collectibles_normalize_display_name");
    expect(MIG).toContain("collectible_duplicate_reviews");
    expect(MIG).toContain("normalized_display_name");
    expect(MIG).toMatch(/not fuzzy merge/i);
    expect(MIG).toMatch(/no auto-merge/i);
    expect(MIG.toLowerCase()).not.toContain("levenshtein");
    expect(MIG).not.toMatch(/automatic merging|fuzzy.?merge\s*\(/i);
  });
});
