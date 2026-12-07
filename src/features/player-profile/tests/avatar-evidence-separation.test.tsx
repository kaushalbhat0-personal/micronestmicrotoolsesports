import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import sharp from "sharp";
import { EvidenceImagePreview } from "@/components/shared/evidence-image-preview";
import { VerifiedPlayerSpotlightView } from "@/components/marketing/verified-player-spotlight";
import { ProfileSections } from "@/app/players/_components/profile-sections";
import type { SpotlightPlayer } from "@/config/player-spotlight";
import { BGMI_OWNERSHIP_BUCKET } from "../domain/bgmi-ownership";
import type { PublicPlayerCard } from "../domain/directory";
import { PUBLIC_PROJECTION_COLUMNS } from "../domain/public-projection";
import { AVATAR_BUCKET } from "../schemas/avatar";
import { PLAYER_SHARE_FIELD_KEYS } from "../share/player-card-model";
import { sanitizeBgmiOwnershipImage } from "../server/bgmi-ownership/sanitize-image";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "../../../..");

function readRepo(relativePath: string): string {
  return readFileSync(join(repoRoot, relativePath), "utf8");
}

const publicCard: PublicPlayerCard = {
  handle: "novaigl",
  display_name: "Nova",
  avatar_url: "https://cdn.example/storage/v1/object/public/public-avatars/nova/avatar.png",
  bio: null,
  country_code: "IN",
  game_key: "bgmi",
  game_name: "BGMI",
  ign: "NovaScout",
  primary_role: "IGL",
  play_modes: ["squad"],
  region_code: "india",
  availability: ["weekend"],
};

describe("avatar and BGMI evidence stay separate", () => {
  it("uses different buckets and public projection fields", () => {
    expect(AVATAR_BUCKET).toBe("public-avatars");
    expect(BGMI_OWNERSHIP_BUCKET).toBe("private-verification");
    expect(PUBLIC_PROJECTION_COLUMNS).toContain("avatar_url");
    expect(PUBLIC_PROJECTION_COLUMNS).not.toContain("storage_path");
    expect(PUBLIC_PROJECTION_COLUMNS).not.toContain("claimed_game_user_id");
    expect(PLAYER_SHARE_FIELD_KEYS).toContain("avatar_url");
    expect(PLAYER_SHARE_FIELD_KEYS).not.toContain("storage_path");
  });

  it("approval changes verification status and does not rewrite avatar_path", () => {
    const sql = readRepo(
      "supabase/migrations/20261128000004_p15_m2b4_decide_decision_id_fix.sql",
    );
    expect(sql).toContain("decide_player_bgmi_ownership_case");
    expect(sql).toContain("update public.player_bgmi_ownership_cases");
    expect(sql).not.toContain("avatar_path");
    expect(sql).not.toContain("player_profiles");
    expect(sql).not.toContain("public-avatars");
  });

  it("keeps 1600x720 evidence dimensions after sanitize", async () => {
    const original = await sharp({
      create: {
        width: 1600,
        height: 720,
        channels: 3,
        background: { r: 12, g: 18, b: 28 },
      },
    })
      .jpeg()
      .toBuffer();
    const sanitized = await sanitizeBgmiOwnershipImage(new Uint8Array(original));
    expect(sanitized.width).toBe(1600);
    expect(sanitized.height).toBe(720);
    expect(sanitized.width / sanitized.height).toBeCloseTo(20 / 9, 5);
  });

  it("renders evidence with landscape contain, not a square crop", () => {
    const html = renderToStaticMarkup(
      <EvidenceImagePreview
        src="https://example.test/signed-evidence"
        alt="BGMI ownership evidence preview"
        openLabel="Open full-size preview"
      />,
    );
    expect(html).toContain("object-contain");
    expect(html).toContain("aspect-[16/9]");
    expect(html).not.toContain("object-cover");
    expect(html).not.toContain("size-28");
    expect(html).toContain("Open full-size preview");
  });

  it("public profile and spotlight use avatar_url, never evidence URLs", () => {
    const profileHtml = renderToStaticMarkup(
      <ProfileSections
        card={publicCard}
        ownershipReviewed={true}
        ownershipLabel="BGMI ownership evidence reviewed"
      />,
    );
    expect(profileHtml).toContain(publicCard.avatar_url);
    expect(profileHtml).toContain("BGMI ownership evidence reviewed");
    expect(profileHtml).not.toContain("private-verification");
    expect(profileHtml).not.toContain("bgmi-ownership");

    const spotlightPlayer: SpotlightPlayer = {
      handle: publicCard.handle,
      display_name: publicCard.display_name,
      avatar_url: publicCard.avatar_url,
      game_key: publicCard.game_key,
      game_name: publicCard.game_name,
      primary_role: publicCard.primary_role,
      region_code: publicCard.region_code,
    };
    const spotlightHtml = renderToStaticMarkup(
      <VerifiedPlayerSpotlightView players={[spotlightPlayer]} />,
    );
    expect(spotlightHtml).toContain(publicCard.avatar_url ?? "");
    expect(spotlightHtml).not.toContain("private-verification");
    expect(spotlightHtml).not.toContain("signed-evidence");
  });

  it("unapproved evidence storage stays private and owner-scoped", () => {
    const storageSql = readRepo("supabase/migrations/20261110000002_storage_foundation.sql");
    expect(storageSql).toContain("'private-verification'");
    expect(storageSql).toContain("private-verification owner read");
    expect(storageSql).toContain("no public access");
    const reviewSource = readRepo(
      "src/features/player-profile/server/bgmi-ownership/review.ts",
    );
    expect(reviewSource).toContain("requireSuperAdmin");
    expect(reviewSource).toContain("createSignedUrl");
    expect(reviewSource).toContain("mintReviewerBgmiOwnershipEvidenceSignedUrl");
    const reviewPage = readRepo("src/app/workspace/moderation/bgmi-ownership/page.tsx");
    expect(reviewPage).toContain("requireSuperAdmin");
    expect(reviewPage).toContain("ReviewCaseCard");
  });
});
