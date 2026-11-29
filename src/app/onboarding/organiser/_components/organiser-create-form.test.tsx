import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { OrganiserCreateForm } from "./organiser-create-form";

describe("OrganiserCreateForm", () => {
  it("renders required fields and create CTA without inventing success copy", () => {
    const html = renderToStaticMarkup(<OrganiserCreateForm />);
    expect(html).toContain('aria-label="Create an organiser"');
    expect(html).toContain('name="slug"');
    expect(html).toContain('name="name"');
    expect(html).toContain('name="regionCode"');
    expect(html).toContain('name="organizerType"');
    expect(html).toContain('name="gameKeys"');
    expect(html).toContain("Create organiser");
    expect(html).not.toContain("Organiser created");
    expect(html).not.toContain('name="trust');
    expect(html).not.toContain('name="role"');
    expect(html).not.toContain('name="created_by"');
  });

  it("states that publication is not granted by creation", () => {
    const html = renderToStaticMarkup(<OrganiserCreateForm />);
    expect(html).toMatch(/moderator review|owner/i);
  });
});
