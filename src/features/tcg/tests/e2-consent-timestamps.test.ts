import { describe, expect, it } from "vitest";
import { applyConsentTransition } from "../domain/consent-timestamps";

describe("P30.1-E2 R1 consent timestamp semantics", () => {
  it("records consented_at on first opt-in", () => {
    const row = applyConsentTransition(null, {
      nextParticipates: true,
      nowIso: "2026-01-01T00:00:00.000Z",
    });
    expect(row).toEqual({
      participates: true,
      consentedAt: "2026-01-01T00:00:00.000Z",
      withdrawnAt: null,
    });
  });

  it("records withdrawn_at on withdrawal and preserves consented_at", () => {
    const opted = applyConsentTransition(null, {
      nextParticipates: true,
      nowIso: "2026-01-01T00:00:00.000Z",
    });
    const withdrawn = applyConsentTransition(opted, {
      nextParticipates: false,
      nowIso: "2026-01-02T00:00:00.000Z",
    });
    expect(withdrawn.participates).toBe(false);
    expect(withdrawn.consentedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(withdrawn.withdrawnAt).toBe("2026-01-02T00:00:00.000Z");
  });

  it("refreshes consented_at and clears withdrawn_at on re-consent", () => {
    const withdrawn = applyConsentTransition(
      {
        participates: false,
        consentedAt: "2026-01-01T00:00:00.000Z",
        withdrawnAt: "2026-01-02T00:00:00.000Z",
      },
      { nextParticipates: true, nowIso: "2026-01-03T00:00:00.000Z" },
    );
    expect(withdrawn.participates).toBe(true);
    expect(withdrawn.consentedAt).toBe("2026-01-03T00:00:00.000Z");
    expect(withdrawn.withdrawnAt).toBeNull();
  });

  it("keeps consented_at on repeated affirmative while already opted in", () => {
    const first = applyConsentTransition(null, {
      nextParticipates: true,
      nowIso: "2026-01-01T00:00:00.000Z",
    });
    const again = applyConsentTransition(first, {
      nextParticipates: true,
      nowIso: "2026-01-04T00:00:00.000Z",
    });
    expect(again.consentedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(again.withdrawnAt).toBeNull();
  });

  it("keeps withdrawn_at on repeated withdraw while already withdrawn", () => {
    const withdrawn = applyConsentTransition(
      {
        participates: true,
        consentedAt: "2026-01-01T00:00:00.000Z",
        withdrawnAt: null,
      },
      { nextParticipates: false, nowIso: "2026-01-02T00:00:00.000Z" },
    );
    const again = applyConsentTransition(withdrawn, {
      nextParticipates: false,
      nowIso: "2026-01-05T00:00:00.000Z",
    });
    expect(again.withdrawnAt).toBe("2026-01-02T00:00:00.000Z");
  });
});
