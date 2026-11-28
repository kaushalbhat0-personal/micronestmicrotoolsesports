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
  it("renders all five sections collapsed with accessible triggers and bodies mounted", () => {
    const html = renderToStaticMarkup(
      <StudioFormAccordion>
        <StudioAccordionSection id="studio-personal" title="Identity">
          <p>Identity body</p>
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
    expect(html).toContain(">Game</span>");
    expect(html).toContain(">Discovery</span>");
    expect(html).toContain(">Trust</span>");
    expect(html).toContain(">Account</span>");

    expect(html.match(/aria-expanded="true"/g) ?? []).toHaveLength(0);
    expect(html.match(/aria-expanded="false"/g) ?? []).toHaveLength(5);
    // React serializes boolean hidden as hidden="" when collapsed.
    expect((html.match(/\shidden(?:=|"|\s|>)/g) ?? []).length).toBeGreaterThanOrEqual(5);

    // Bodies stay mounted (hidden) so form state is preserved when expanding.
    expect(html).toContain("Identity body");
    expect(html).toContain("Game body");
    expect(html).toContain("Trust body");
    expect(html).toContain('aria-controls=');
    expect(html).toContain('type="button"');
  });
});
