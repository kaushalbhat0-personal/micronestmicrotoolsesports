// P27.2-B static UI / domain / form contract tests.
// No live database authorization — RPC authority remains covered by SQL audits.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ORGANIZER_WRITES_ENABLED,
} from "@/features/organizers/server/organizer-writer";
import { MODERATION_WRITES_ENABLED } from "@/features/moderation/server/report-writer";
import { TOURNAMENT_WRITES_ENABLED } from "@/features/tournaments/server/tournament-writer";
import {
  TOURNAMENT_MODERATED_PUBLISHING_ENABLED,
  canEditTournamentLifecycle,
  canSubmitTournamentLifecycle,
  canWithdrawTournamentLifecycle,
  isTournamentModerationDecision,
  latestReturnToDraftReason,
  tournamentLifecycleLabel,
} from "@/features/tournaments/domain/moderation";
import {
  parseCreateTournamentForm,
  parseUpdateTournamentForm,
} from "@/app/workspace/organizer/_lib/forms";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..", "..");

const TOURNAMENT_BASE = {
  organizerId: "11111111-1111-4111-8111-111111111111",
  slug: "city-clash-cup",
  title: "City Clash Cup",
  gameKey: "bgmi",
  regionCode: "india",
  format: "team",
  startsAt: "2026-12-01T10:00:00.000Z",
  endsAt: "2026-12-02T18:00:00.000Z",
  timezone: "Asia/Kolkata",
  registrationUrl: "https://organizer.example/register",
};

describe("P27.2-B kill switches and narrow enablement", () => {
  it("keeps broad write flags false while moderated publishing UI is enabled", () => {
    expect(ORGANIZER_WRITES_ENABLED).toBe(false);
    expect(TOURNAMENT_WRITES_ENABLED).toBe(false);
    expect(MODERATION_WRITES_ENABLED).toBe(false);
    expect(TOURNAMENT_MODERATED_PUBLISHING_ENABLED).toBe(true);
  });
});

describe("P27.2-B lifecycle vocabulary helpers", () => {
  it("labels submitted as Pending review without inventing DB states", () => {
    expect(tournamentLifecycleLabel("draft")).toBe("Draft");
    expect(tournamentLifecycleLabel("submitted")).toBe("Pending review");
    expect(tournamentLifecycleLabel("published")).toBe("Published");
    expect(tournamentLifecycleLabel("unpublished")).toBe("Withdrawn");
  });

  it("gates edit / submit / withdraw by lifecycle", () => {
    expect(canEditTournamentLifecycle("draft")).toBe(true);
    expect(canEditTournamentLifecycle("unpublished")).toBe(true);
    expect(canEditTournamentLifecycle("submitted")).toBe(false);
    expect(canEditTournamentLifecycle("published")).toBe(false);
    expect(canSubmitTournamentLifecycle("draft")).toBe(true);
    expect(canSubmitTournamentLifecycle("unpublished")).toBe(true);
    expect(canSubmitTournamentLifecycle("submitted")).toBe(false);
    expect(canWithdrawTournamentLifecycle("published")).toBe(true);
    expect(canWithdrawTournamentLifecycle("draft")).toBe(false);
  });

  it("accepts only approved moderation decisions", () => {
    expect(isTournamentModerationDecision("publish")).toBe(true);
    expect(isTournamentModerationDecision("return_to_draft")).toBe(true);
    expect(isTournamentModerationDecision("approve")).toBe(false);
    expect(isTournamentModerationDecision("reject")).toBe(false);
  });

  it("surfaces latest return_to_draft reason for organiser feedback", () => {
    expect(
      latestReturnToDraftReason([
        {
          id: "1",
          tournamentId: "t",
          decision: "publish",
          fromLifecycle: "submitted",
          toLifecycle: "published",
          reason: "Looks good",
          createdAt: "2026-01-02T00:00:00Z",
          reviewerId: null,
        },
        {
          id: "2",
          tournamentId: "t",
          decision: "return_to_draft",
          fromLifecycle: "submitted",
          toLifecycle: "draft",
          reason: "Fix registration URL",
          createdAt: "2026-01-01T00:00:00Z",
          reviewerId: null,
        },
      ]),
    ).toBe("Fix registration URL");
  });
});

describe("P27.2-B draft form validation", () => {
  it("accepts a complete create payload", () => {
    const parsed = parseCreateTournamentForm({ ...TOURNAMENT_BASE });
    expect(parsed.ok).toBe(true);
  });

  it("auto-generates a slug from the title when slug is omitted", () => {
    const { slug: _omit, ...withoutSlug } = TOURNAMENT_BASE;
    void _omit;
    const parsed = parseCreateTournamentForm({
      ...withoutSlug,
      title: "BGMI ₹1 Lakh Showdown",
    });
    expect(parsed.ok).toBe(true);
    expect((parsed.value as { slug: string }).slug).toBe("bgmi-1-lakh-showdown");
  });

  it("rejects missing registration URL and protected lifecycle fields", () => {
    expect(
      parseCreateTournamentForm({ ...TOURNAMENT_BASE, registrationUrl: "" }).ok,
    ).toBe(false);
    expect(
      parseCreateTournamentForm({
        ...TOURNAMENT_BASE,
        lifecycle: "published",
      }).ok,
    ).toBe(false);
  });

  it("accepts editable draft update fields and rejects slug/game mutation", () => {
    const ok = parseUpdateTournamentForm("11111111-1111-4111-8111-111111111111", {
      title: "City Clash Cup Revised",
      regionCode: "india",
      format: "team",
      startsAt: TOURNAMENT_BASE.startsAt,
      endsAt: TOURNAMENT_BASE.endsAt,
      timezone: "Asia/Kolkata",
      registrationUrl: "https://organizer.example/register",
    });
    expect(ok.ok).toBe(true);

    const blocked = parseUpdateTournamentForm("11111111-1111-4111-8111-111111111111", {
      title: "City Clash Cup Revised",
      regionCode: "india",
      format: "team",
      startsAt: TOURNAMENT_BASE.startsAt,
      endsAt: TOURNAMENT_BASE.endsAt,
      timezone: "Asia/Kolkata",
      registrationUrl: "https://organizer.example/register",
      slug: "mutated-slug",
    });
    expect(blocked.ok).toBe(false);
  });

  it("converts IST wall date/time into stored UTC instants at the form boundary", () => {
    const parsed = parseCreateTournamentForm({
      ...TOURNAMENT_BASE,
      startsDate: "2026-12-01",
      startsTime: "15:30",
      endsDate: "2026-12-02",
      endsTime: "23:30",
      timezone: "Asia/Kolkata",
    });
    expect(parsed.ok).toBe(true);
    const value = parsed.value as {
      startsAt: string;
      endsAt: string;
    };
    expect(value.startsAt).toBe("2026-12-01T10:00:00.000Z");
    expect(value.endsAt).toBe("2026-12-02T18:00:00.000Z");
  });

  it("rejects end before start for wall-clock inputs", () => {
    expect(
      parseCreateTournamentForm({
        ...TOURNAMENT_BASE,
        startsDate: "2026-12-02",
        startsTime: "18:00",
        endsDate: "2026-12-01",
        endsTime: "10:00",
        timezone: "Asia/Kolkata",
      }).ok,
    ).toBe(false);
  });

  it("converts rupee inputs to minor units and preserves null vs zero", () => {
    const free = parseCreateTournamentForm({
      ...TOURNAMENT_BASE,
      entryFeeRupees: "0",
      prizePoolRupees: "",
    });
    expect(free.ok).toBe(true);
    const freeValue = free.value as {
      entryFee?: { amountMinor: number; currency: string } | null;
      prizePool?: { amountMinor: number; currency: string } | null;
    };
    expect(freeValue.entryFee).toEqual({ amountMinor: 0, currency: "INR" });
    expect(freeValue.prizePool).toBeUndefined();

    const large = parseCreateTournamentForm({
      ...TOURNAMENT_BASE,
      entryFeeRupees: "99",
      prizePoolRupees: "1,00,000",
    });
    expect(large.ok).toBe(true);
    const largeValue = large.value as {
      entryFee: { amountMinor: number };
      prizePool: { amountMinor: number };
    };
    expect(largeValue.entryFee.amountMinor).toBe(9900);
    expect(largeValue.prizePool.amountMinor).toBe(10_000_000);

    const decimal = parseCreateTournamentForm({
      ...TOURNAMENT_BASE,
      entryFeeRupees: "1234.50",
      prizePoolRupees: "₹12,50,000",
    });
    expect(decimal.ok).toBe(true);
    const decimalValue = decimal.value as {
      entryFee: { amountMinor: number };
      prizePool: { amountMinor: number };
    };
    expect(decimalValue.entryFee.amountMinor).toBe(123450);
    expect(decimalValue.prizePool.amountMinor).toBe(125_000_000);
  });

  it("rejects invalid rupee precision at the form boundary", () => {
    expect(
      parseCreateTournamentForm({
        ...TOURNAMENT_BASE,
        entryFeeRupees: "1.234",
      }).ok,
    ).toBe(false);
  });
});

describe("P27.2-B server integration wiring (static)", () => {
  it("organiser actions call moderated RPC wrappers only", () => {
    const actions = readFileSync(
      join(root, "app", "workspace", "organizer", "actions.ts"),
      "utf8",
    );
    const server = readFileSync(
      join(root, "features", "tournaments", "server", "tournament-moderation.ts"),
      "utf8",
    );
    expect(actions).toContain('from "@/features/tournaments/server/tournament-moderation"');
    expect(actions).toContain("submitTournamentForReview");
    expect(actions).toContain("withdrawTournament");
    expect(actions).not.toMatch(/\.(insert|update|delete|upsert)\(/);
    expect(server).toContain("tournamentSlugCandidate");
    expect(server).toContain("TOURNAMENT_SLUG_MAX_ALLOCATION_ATTEMPTS");
    expect(server).toContain("slug already exists");
  });

  it("moderation server uses DEFINER RPC names from P27.2", () => {
    const server = readFileSync(
      join(root, "features", "tournaments", "server", "tournament-moderation.ts"),
      "utf8",
    );
    expect(server).toContain('rpc("create_tournament_draft"');
    expect(server).toContain('rpc("update_tournament_draft"');
    expect(server).toContain('rpc("submit_tournament_for_review"');
    expect(server).toContain('rpc("decide_tournament_moderation"');
    expect(server).toContain('rpc("withdraw_tournament"');
    expect(server).toContain('rpc("list_submitted_tournaments_for_moderation"');
    expect(server).toContain('rpc("list_tournament_moderation_decisions"');
    expect(server).toContain("requireSuperAdmin");
  });

  it("organiser tournament pages gate unverified creates and show lifecycle UX", () => {
    const listPage = readFileSync(
      join(root, "app", "workspace", "organizer", "tournaments", "page.tsx"),
      "utf8",
    );
    const newPage = readFileSync(
      join(root, "app", "workspace", "organizer", "tournaments", "new", "page.tsx"),
      "utf8",
    );
    const editPage = readFileSync(
      join(
        root,
        "app",
        "workspace",
        "organizer",
        "tournaments",
        "[id]",
        "edit",
        "page.tsx",
      ),
      "utf8",
    );
    const editForm = readFileSync(
      join(
        root,
        "app",
        "workspace",
        "organizer",
        "tournaments",
        "_components",
        "tournament-edit-form.tsx",
      ),
      "utf8",
    );
    const lifecycleActions = readFileSync(
      join(
        root,
        "app",
        "workspace",
        "organizer",
        "tournaments",
        "_components",
        "tournament-lifecycle-actions.tsx",
      ),
      "utf8",
    );
    const boundary = readFileSync(
      join(root, "app", "workspace", "organizer", "_lib", "boundary.ts"),
      "utf8",
    );
    const actions = readFileSync(
      join(root, "app", "workspace", "organizer", "actions.ts"),
      "utf8",
    );
    expect(listPage).toContain('trustState === "confirmed"');
    expect(listPage).toContain("tournamentStatusLabel");
    expect(newPage).toContain("Organiser verification required");
    expect(editPage).toContain("latestReturnToDraftReason");
    expect(editForm).toContain("TournamentLifecycleActions");
    expect(editForm).toContain("Returned to draft");
    expect(editForm).toContain('lifecycle === "draft"');
    expect(lifecycleActions).toContain("Submit withdrawn listing for review");
    expect(lifecycleActions).toContain("canSubmitTournamentLifecycle(lifecycle)");
    expect(boundary).toContain("TOURNAMENT_WITHDRAWN_UPDATE_SUCCESS_MESSAGE");
    expect(actions).toContain('updated.lifecycle === "unpublished"');
  });

  it("super-admin tournament review requires reason and uses decide RPC path", () => {
    const card = readFileSync(
      join(
        root,
        "app",
        "workspace",
        "moderation",
        "tournaments",
        "_components",
        "tournament-review-card.tsx",
      ),
      "utf8",
    );
    expect(card).toContain('value="publish"');
    expect(card).toContain('value="return_to_draft"');
    expect(card).toContain("minLength={5}");
    expect(card).toContain("Decision history");
    expect(card).toContain("Self-approval");
  });
});
