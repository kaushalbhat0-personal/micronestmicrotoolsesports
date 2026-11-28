import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  DirectoryEmptyPanel,
  DirectoryHero,
  DirectoryPageShell,
  InvalidFiltersBanner,
} from "./directory-shell";

describe("DirectoryShell primitives", () => {
  it("renders an accessible arena hero without rounded chrome", () => {
    const html = renderToStaticMarkup(
      <DirectoryHero eyebrow="Players" title="Discover players" lede={<p>Consent-first registry.</p>} />,
    );
    expect(html).toContain("<h1");
    expect(html).toContain("Discover players");
    expect(html).toContain("bg-arena-950");
    expect(html).not.toContain("rounded-lg");
  });

  it("omits the invalid-filter banner when the list is empty", () => {
    expect(renderToStaticMarkup(<InvalidFiltersBanner invalid={[]} />)).toBe("");
  });

  it("lists ignored filters in the banner", () => {
    const html = renderToStaticMarkup(<InvalidFiltersBanner invalid={["role", "region"]} />);
    expect(html).toContain('role="status"');
    expect(html).toContain("role, region");
  });

  it("wraps directory pages in the shared content width", () => {
    const html = renderToStaticMarkup(
      <DirectoryPageShell>
        <p>Body</p>
      </DirectoryPageShell>,
    );
    expect(html).toContain("max-w-6xl");
    expect(html).toContain("Body");
  });

  it("renders empty panels with display headings", () => {
    const html = renderToStaticMarkup(
      <DirectoryEmptyPanel title="No teams yet">
        <p>Nothing matches.</p>
      </DirectoryEmptyPanel>,
    );
    expect(html).toContain("No teams yet");
    expect(html).toContain("Nothing matches");
  });
});
