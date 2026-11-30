import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TournamentEditForm } from "./tournament-edit-form";
import {
  WorkspaceEmptyOrganizers,
  WorkspaceSignInPrompt,
  WorkspaceUnavailable,
} from "../../_components/workspace-states";

const here = dirname(fileURLToPath(import.meta.url));

describe("UI-01D organiser form wording", () => {
  it("uses human labels on the create form (no developer ISO/minor wording)", () => {
    const source = readFileSync(join(here, "tournament-draft-form.tsx"), "utf8");
    expect(source).toContain("Tournament title");
    expect(source).toContain("Public URL");
    expect(source).toContain("slugifyTournamentTitle");
    expect(source).toContain("Generated automatically from the title");
    expect(source).toContain("Entry fee");
    expect(source).toContain("Prize pool");
    expect(source).toContain('dateName="startsDate"');
    expect(source).toContain('timeName="startsTime"');
    expect(source).toContain('name="entryFeeRupees"');
    expect(source).toContain("does not grant publishing approval");
    expect(source).not.toMatch(/name="slug"/);
    expect(source).not.toMatch(/UTC ISO/i);
    expect(source).not.toMatch(/minor units/i);
    expect(source).not.toMatch(/Game key/i);
    expect(source).not.toMatch(/Region code/i);
    expect(source).not.toMatch(/Currency ISO/i);

    const fields = readFileSync(join(here, "tournament-form-fields.tsx"), "utf8");
    expect(fields).toContain("India Standard Time");
    expect(fields).toContain('type="date"');
    expect(fields).toContain('type="time"');
  });

  it("renders edit wall-clock and rupee defaults without raw ISO/minor fields", () => {
    const html = renderToStaticMarkup(
      <TournamentEditForm
        tournamentId="11111111-1111-4111-8111-111111111111"
        lifecycle="draft"
        canWithdrawRole
        rejectionReason={null}
        initial={{
          title: "City Clash Cup",
          regionCode: "india",
          format: "team",
          timezone: "Asia/Kolkata",
          startsDate: "2026-12-01",
          startsTime: "15:30",
          endsDate: "2026-12-02",
          endsTime: "23:30",
          registrationUrl: "https://organizer.example/register",
          description: "",
          contactInstructions: "",
          entryFeeRupees: "99",
          prizePoolRupees: "100000",
          registrationClosesDate: "",
          registrationClosesTime: "",
          slug: "city-clash-cup",
          gameLabel: "BGMI",
        }}
      />,
    );
    expect(html).toContain('value="2026-12-01"');
    expect(html).toContain('value="15:30"');
    expect(html).toContain('value="99"');
    expect(html).toContain("Submit for review");
    expect(html).not.toMatch(/name="startsAt"/);
    expect(html).not.toMatch(/entryFeeMinor/i);
    expect(html).not.toMatch(/UTC ISO/i);
  });
});

describe("UI-01D organiser workspace states", () => {
  it("renders empty, sign-in and unavailable states with FRAGIX framing", () => {
    expect(renderToStaticMarkup(<WorkspaceSignInPrompt />)).toContain("Sign in required");
    expect(renderToStaticMarkup(<WorkspaceUnavailable />)).toContain("unavailable");
    const empty = renderToStaticMarkup(<WorkspaceEmptyOrganizers />);
    expect(empty).toContain("No organiser profiles yet");
    expect(empty).toContain("Create organiser");
  });
});
