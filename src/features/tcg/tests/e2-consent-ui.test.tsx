import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TcgParticipationSection } from "../components/consent/tcg-participation-section";
import type { IdentityCardViewModel } from "../domain/identity-card";
import { TCG_FIXTURE_ART } from "../fixtures/artwork";

async function noopAction() {
  return { ok: true, message: "" };
}

const preview: IdentityCardViewModel = {
  family: "identity",
  rarity: "common",
  displayName: "Aarav Kole",
  handle: "@aarav_kole",
  game: "BGMI",
  role: "Entry fragger",
  region: "India",
  edition: "Identity v1",
  activityLevel: 1,
  artworkSrc: TCG_FIXTURE_ART.aarav,
  artworkAlt: "Fixture",
};

describe("P30.1-E2 consent UI", () => {
  it("explains separate permissions and unrecallable downloads", () => {
    const html = renderToStaticMarkup(
      <TcgParticipationSection
        participates={false}
        isDiscoverable={false}
        mode="not_enabled"
        serialLabel={null}
        previewCard={null}
        setParticipationAction={noopAction}
        ensureCardAction={noopAction}
      />,
    );
    expect(html).toContain("two different permissions");
    expect(html).toContain("cannot be recalled");
    expect(html).toContain("Enable TCG participation");
    expect(html).toContain("Withdraw participation");
    expect(html).not.toContain("Export PNG");
    expect(html).not.toContain("Share");
    expect(html).not.toContain("Collection");
  });

  it("shows private preview without export affordances", () => {
    const html = renderToStaticMarkup(
      <TcgParticipationSection
        participates={true}
        isDiscoverable={false}
        mode="private_preview"
        serialLabel="FX-SI-ABCD1234"
        previewCard={preview}
        setParticipationAction={noopAction}
        ensureCardAction={noopAction}
      />,
    );
    expect(html).toContain("Private preview");
    expect(html).toContain("not an export");
    expect(html).toContain("Aarav Kole");
    expect(html).toContain("FX-SI-ABCD1234");
    expect(html).not.toContain("ATK");
  });
});
