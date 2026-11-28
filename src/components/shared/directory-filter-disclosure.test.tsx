import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { countActiveFilters } from "./count-active-filters";
import { DirectoryFilterDisclosure } from "./directory-filter-disclosure";

describe("countActiveFilters", () => {
  it("counts defined non-empty filter values", () => {
    expect(countActiveFilters({ game: "bgmi", region: undefined, query: "" })).toBe(1);
    expect(countActiveFilters({ game: "bgmi", region: "india", query: "nova" })).toBe(3);
  });
});

describe("DirectoryFilterDisclosure", () => {
  it("renders an accessible collapsed toggle with chevron and active count", () => {
    const html = renderToStaticMarkup(
      <DirectoryFilterDisclosure activeCount={2}>
        <form aria-label="Filter probe">
          <input name="query" />
        </form>
      </DirectoryFilterDisclosure>,
    );
    expect(html).toContain("Show filters (2 active)");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("aria-controls");
    expect(html).toContain("min-h-[44px]");
    expect(html).toContain("▾");
    expect(html).toContain("lg:hidden");
    expect(html).toContain("hidden lg:block");
  });
});
