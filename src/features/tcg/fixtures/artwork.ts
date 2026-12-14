/**
 * Local fictional artwork copied from approved P30.1-D evidence.
 * Paths are under public/ — never arbitrary remote URLs.
 */
export const TCG_FIXTURE_ART = {
  aarav: "/assets/tcg/fixtures/tcg-art-aarav.jpg",
  riya: "/assets/tcg/fixtures/tcg-art-riya.jpg",
  veda: "/assets/tcg/fixtures/tcg-art-veda.jpg",
  season: "/assets/tcg/fixtures/tcg-art-season.jpg",
  tactical: "/assets/tcg/fixtures/tcg-art-tactical.jpg",
  support: "/assets/tcg/fixtures/tcg-art-support.jpg",
  cardBack: "/assets/tcg/fixtures/tcg-card-back.jpg",
} as const;

export type TcgFixtureArtKey = keyof typeof TCG_FIXTURE_ART;
