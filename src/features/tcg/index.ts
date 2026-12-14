// Public barrel for FRAGIX TCG (P30.1-E1 design system + E2 domain helpers).
// Server writers stay importable from feature paths — not re-exported here for clients.

export {
  TCG_RARITIES,
  TCG_RARITY_VISUALS,
  getRarityVisual,
  isTcgRarity,
  rarityLabel,
  type TcgRarity,
  type TcgRarityVisual,
} from "./domain/rarity";

export {
  TCG_CARD_FAMILIES,
  TCG_GAME_CARD_TYPES,
  familyChipLabel,
  gameTypeChipLabel,
  isTcgCardFamily,
  isTcgGameCardType,
  type TcgCardFamily,
  type TcgGameCardType,
} from "./domain/card-family";

export {
  TCG_CARD_MASTER,
  TCG_CARD_THUMBNAIL,
  TCG_CARD_HIRES,
} from "./domain/dimensions";

export { TCG_MOCK_CAPTION } from "./domain/mock-caption";

export {
  assertNoCombatStatsOnIdentity,
  isIdentityCardViewModel,
  type IdentityCardViewModel,
} from "./domain/identity-card";

export {
  gameCardShowsCombatRail,
  isGameCardViewModel,
  type GameCardViewModel,
} from "./domain/game-card";

export { IdentityCard } from "./components/identity-card/identity-card";
export { GameCard } from "./components/game-card/game-card";
export { CardBack } from "./components/card-back/card-back";
export {
  CollectionCardThumbnail,
  type CollectionThumbCard,
} from "./components/collection-card-thumbnail/collection-card-thumbnail";
export {
  RarityTag,
  RarityComparisonStrip,
} from "./components/rarity-frame/rarity-frame";
export { TcgDesignSystemShowcase } from "./components/showcase/tcg-design-system-showcase";

export { TCG_FIXTURE_ART } from "./fixtures/artwork";
export { IDENTITY_CARD_FIXTURES } from "./fixtures/identity-cards";
export { GAME_CARD_FIXTURES } from "./fixtures/game-cards";

export {
  assertNoForbiddenPublicTcgFields,
  resolveTcgOwnerUiMode,
  TCG_PUBLIC_FORBIDDEN_KEYS,
  TCG_PUBLIC_IDENTITY_FIELDS,
  type TcgOwnerCardState,
  type TcgOwnerUiMode,
  type TcgParticipationState,
  type TcgPublicIdentityCard,
} from "./domain/participation";

export { TcgParticipationSection } from "./components/consent/tcg-participation-section";
export { TCG_IDENTITY_WRITES_ENABLED } from "./server/flags";
