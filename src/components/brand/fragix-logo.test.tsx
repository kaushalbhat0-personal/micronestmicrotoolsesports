import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FRAGIX_LOGO_SRC, FragixLogo } from "./fragix-logo";

describe("FragixLogo", () => {
  it("references the space-free official public logo asset via next/image", () => {
    expect(FRAGIX_LOGO_SRC).toBe("/assets/Logo/fragix-logo.png");
    const html = renderToStaticMarkup(<FragixLogo size="sm" />);
    expect(html).toContain("/assets/Logo/fragix-logo.png");
    expect(html).not.toContain("Fragix%20Logo");
    expect(html).not.toContain("Fragix Logo.png");
    expect(html).toContain("object-contain");
  });
});
