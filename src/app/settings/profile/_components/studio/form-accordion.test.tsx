import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  StudioAccordionSection,
  StudioFormAccordion,
} from "./form-accordion";
import {
  ensureSectionOpen,
  resolveStudioSectionId,
  STUDIO_SECTION_IDS,
  STUDIO_SECTION_NAV,
  toggleSectionOpen,
} from "./studio-sections";

const studioDir = dirname(fileURLToPath(import.meta.url));

describe("resolveStudioSectionId", () => {
  it("maps each nav hash to its section id", () => {
    for (const link of STUDIO_SECTION_NAV) {
      expect(resolveStudioSectionId(link.href)).toBe(link.id);
      expect(resolveStudioSectionId(link.id)).toBe(link.id);
    }
  });

  it("maps nested Player ID hash into the Game accordion", () => {
    expect(resolveStudioSectionId("#bgmi-player-id-settings")).toBe("studio-game");
  });

  it("returns null for unrelated hashes", () => {
    expect(resolveStudioSectionId("#live-card-preview-heading")).toBeNull();
    expect(resolveStudioSectionId("")).toBeNull();
  });
});

describe("accordion open-state helpers", () => {
  it("starts conceptually empty (all collapsed)", () => {
    const open = new Set<string>();
    expect(STUDIO_SECTION_IDS.every((id) => !open.has(id))).toBe(true);
  });

  it("toggles a section open then closed independently", () => {
    let open = new Set<string>();
    open = toggleSectionOpen(open, "studio-personal");
    expect(open.has("studio-personal")).toBe(true);
    expect(open.has("studio-game")).toBe(false);

    open = toggleSectionOpen(open, "studio-game");
    expect(open.has("studio-personal")).toBe(true);
    expect(open.has("studio-game")).toBe(true);

    open = toggleSectionOpen(open, "studio-personal");
    expect(open.has("studio-personal")).toBe(false);
    expect(open.has("studio-game")).toBe(true);
  });

  it("ensureSectionOpen never collapses an already-open section (nav/hash)", () => {
    let open = toggleSectionOpen(new Set(), "studio-discovery");
    open = ensureSectionOpen(open, "studio-discovery");
    expect([...open]).toEqual(["studio-discovery"]);

    open = ensureSectionOpen(open, "studio-account");
    expect(open.has("studio-discovery")).toBe(true);
    expect(open.has("studio-account")).toBe(true);
  });
});

describe("StudioFormAccordion markup", () => {
  it("renders all studio sections with accessible triggers and bodies mounted", () => {
    const html = renderToStaticMarkup(
      <StudioFormAccordion>
        <StudioAccordionSection id="studio-personal" title="Identity">
          <p>Identity body</p>
        </StudioAccordionSection>
        <StudioAccordionSection id="studio-how-you-play" title="How you play">
          <p>Intent body</p>
        </StudioAccordionSection>
        <StudioAccordionSection id="studio-game" title="Game">
          <p>Game body</p>
        </StudioAccordionSection>
        <StudioAccordionSection id="studio-discovery" title="Discovery">
          <p>Discovery body</p>
        </StudioAccordionSection>
        <StudioAccordionSection id="bgmi-ownership-verification" title="Trust">
          <p>Trust body</p>
        </StudioAccordionSection>
        <StudioAccordionSection id="studio-account" title="Account">
          <p>Account body</p>
        </StudioAccordionSection>
      </StudioFormAccordion>,
    );

    for (const id of STUDIO_SECTION_IDS) {
      expect(html).toContain(`id="${id}"`);
    }

    expect(html).toContain(">Identity</span>");
    expect(html).toContain(">How you play</span>");
    expect(html).toContain(">Game</span>");
    expect(html).toContain(">Discovery</span>");
    expect(html).toContain(">Trust</span>");
    expect(html).toContain(">Account</span>");

    expect(html.match(/aria-expanded="true"/g) ?? []).toHaveLength(
      STUDIO_SECTION_IDS.length,
    );
    expect(html.match(/aria-expanded="false"/g) ?? []).toHaveLength(0);

    // Bodies stay mounted (hidden) so form state is preserved when expanding.
    expect(html).toContain("Identity body");
    expect(html).toContain("Intent body");
    expect(html).toContain("Game body");
    expect(html).toContain("Trust body");
    expect(html).toContain('aria-controls=');
    expect(html).toContain('type="button"');

    // Accordion headings are the sole visible section navigation — no jump-link row.
    expect(html).not.toContain('aria-label="Identity studio sections"');
    expect(html).not.toContain('href="#studio-personal"');
    expect(html).not.toContain('href="#studio-how-you-play"');
    expect(html).not.toContain('href="#studio-game"');
    expect(html).not.toContain('href="#studio-discovery"');
    expect(html).not.toContain('href="#bgmi-ownership-verification"');
    expect(html).not.toContain('href="#studio-account"');
  });
});

describe("studio chrome — no duplicate section nav", () => {
  it("removes StudioSectionNav from the profile settings page", () => {
    const pageSrc = readFileSync(join(studioDir, "../../page.tsx"), "utf8");
    expect(pageSrc).not.toContain("StudioSectionNav");
    expect(pageSrc).not.toContain("section-nav");
    expect(pageSrc).toContain("StudioFormAccordion");
    expect(pageSrc).toContain('title="Identity"');
    expect(pageSrc).toContain('title="Game"');
    expect(pageSrc).toContain('title="Discovery"');
    expect(pageSrc).toContain('title="Trust"');
    expect(pageSrc).toContain('title="Account"');
  });

  it("deletes the redundant section-nav module", () => {
    expect(existsSync(join(studioDir, "section-nav.tsx"))).toBe(false);
  });
});
