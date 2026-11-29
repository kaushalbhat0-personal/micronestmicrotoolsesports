import { describe, expect, it } from "vitest";
import { canAccessOrganizerWorkspace } from "../server/organizer-context";

describe("canAccessOrganizerWorkspace", () => {
  it("allows owner, admin, and editor", () => {
    expect(canAccessOrganizerWorkspace("owner")).toBe(true);
    expect(canAccessOrganizerWorkspace("admin")).toBe(true);
    expect(canAccessOrganizerWorkspace("editor")).toBe(true);
  });
});
