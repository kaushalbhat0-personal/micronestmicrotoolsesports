import { describe, expect, it } from "vitest";
import { PUBLIC_PROJECTION_COLUMNS } from "@/features/player-profile/domain/public-projection";
import { TCG_PUBLIC_IDENTITY_FIELDS } from "../domain/participation";

describe("P30.1-E2 does not widen frozen public projection", () => {
  it("keeps the directory projection at twelve columns", () => {
    expect([...PUBLIC_PROJECTION_COLUMNS]).toEqual([
      "handle",
      "display_name",
      "avatar_url",
      "bio",
      "country_code",
      "game_key",
      "game_name",
      "ign",
      "primary_role",
      "play_modes",
      "region_code",
      "availability",
    ]);
  });

  it("keeps TCG public fields on a separate allowlist", () => {
    expect(TCG_PUBLIC_IDENTITY_FIELDS).not.toContain("bio");
    expect(TCG_PUBLIC_IDENTITY_FIELDS).not.toContain("play_modes");
    expect(TCG_PUBLIC_IDENTITY_FIELDS).toContain("editionSlug");
    expect(TCG_PUBLIC_IDENTITY_FIELDS).toContain("serialLabel");
  });
});
