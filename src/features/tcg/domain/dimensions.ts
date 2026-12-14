/** Canonical FRAGIX TCG face sizes (P30.1-D). */
export const TCG_CARD_MASTER = {
  width: 750,
  height: 1050,
  aspect: "5 / 7",
} as const;

export const TCG_CARD_THUMBNAIL = {
  width: 300,
  height: 420,
  aspect: "5 / 7",
} as const;

export const TCG_CARD_HIRES = {
  width: 1500,
  height: 2100,
} as const;
