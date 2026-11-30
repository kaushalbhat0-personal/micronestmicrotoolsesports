import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicTournamentCard } from "@/features/tournaments/domain/public-card";
import { TournamentShowcaseView } from "./tournament-showcase";

const CARD: PublicTournamentCard = {
  slug: "monsoon-showdown-cup",
  title: "Monsoon Showdown Cup",
  game_key: "bgmi",
  region_code: "india",
  format: "team",
  starts_at: "2099-12-01T10:00:00.000Z",
  ends_at: "2099-12-03T18:00:00.000Z",
  timezone: "Asia/Kolkata",
  entry_fee: { amountMinor: 0, currency: "INR" },
  prize_pool: { amountMinor: 10000000, currency: "INR" },
  organizer: { kind: "independent", name: "Nova Events", slug: null, verified: false },
  lifecycle: "published",
  registration_url: "https://events.example.com/register",
  registration_closes_at: null,
  status: "upcoming",
};

describe("TournamentShowcaseView", () => {
  it("renders live cards with links and never invents listings", () => {
    const html = renderToStaticMarkup(<TournamentShowcaseView cards={[CARD]} />);
    expect(html).toContain("Monsoon Showdown Cup");
    expect(html).toContain('href="/tournaments/monsoon-showdown-cup"');
    expect(html).toContain("₹1,00,000");
    expect(html).not.toContain("/tournaments/sample");
  });

  it("shows an honest empty state when nothing is published", () => {
    const html = renderToStaticMarkup(<TournamentShowcaseView cards={[]} />);
    expect(html).toContain("No tournaments listed yet");
    expect(html).toContain('href="/tournaments"');
  });

  it("surfaces a temporary failure without technical detail", () => {
    const html = renderToStaticMarkup(<TournamentShowcaseView cards={[]} loadFailed />);
    expect(html).toContain("temporarily unavailable");
    expect(html).not.toContain("RPC");
    expect(html).not.toContain("owner_user_id");
  });
});
