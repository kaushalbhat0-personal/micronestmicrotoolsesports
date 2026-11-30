import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FRAGIX_LOGO_SRC, FragixLogo } from "./fragix-logo";

describe("FragixLogo", () => {
  it("references the official public logo asset via next/image", () => {
    expect(FRAGIX_LOGO_SRC).toBe("/assets/Logo/Fragix Logo.png");
    const html = renderToStaticMarkup(<FragixLogo size="sm" />);
    // Optimizer encodes the space once → Fragix%20Logo.png in the image URL.
    expect(html).toMatch(/Fragix(%20| )Logo\.png/);
    expect(html).toContain("object-contain");
  });
});
