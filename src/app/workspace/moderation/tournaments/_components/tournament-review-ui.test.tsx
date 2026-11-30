import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));

describe("UI-01E moderation review wording", () => {
  it("uses human decision labels and sectioned review chrome", () => {
    const card = readFileSync(join(here, "tournament-review-card.tsx"), "utf8");
    expect(card).toContain("Approve tournament");
    expect(card).toContain("Return for changes");
    expect(card).toContain("Confirm approve and publish");
    expect(card).toContain("moderationDecisionLabelOrFallback");
    expect(card).toContain("formatEntryFeeInr");
    expect(card).toContain("formatTournamentDateTimeLine");
    expect(card).toContain("Organiser verification is separate");
    expect(card).not.toMatch(/\{d\.decision\}/);
    expect(card).not.toMatch(/UTC ISO/i);
  });

  it("keeps decisions on the authenticated server action path", () => {
    const actions = readFileSync(join(here, "..", "actions.ts"), "utf8");
    expect(actions).toContain("decideTournamentModeration");
    expect(actions).toContain("moderationDecisionLabel");
    expect(actions).not.toMatch(/\.(insert|update|delete|upsert)\(/);
  });

  it("surfaces pending review count and empty/error states on the queue page", () => {
    const page = readFileSync(join(here, "..", "page.tsx"), "utf8");
    expect(page).toContain("pending review");
    expect(page).toContain("No submissions waiting");
    expect(page).toContain("Queue unavailable");
    expect(page).toContain("requireSuperAdmin");
  });
});
