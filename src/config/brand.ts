// Canonical FRAGIX brand colour constants (UI-01B + tricolour update).
// CSS tokens in src/app/globals.css are the runtime source of truth for UI.
// Keep these values aligned when auditing Share Kit / canvas renderers.
// Official logo artwork is never recoloured — these tokens drive UI chrome only.

export const FRAGIX_BRAND = {
  /** India saffron — primary actions, active nav, highlights. */
  saffron: "#FF9933",
  saffronHover: "#E8881C",
  saffronHighlight: "#FFB366",
  /** India green — success, verified, approved states only. */
  indiaGreen: "#138808",
  /** Ashoka Chakra navy — restrained secondary accents. */
  chakraNavy: "#000080",
  white: "#FFFFFF",
  silverBright: "#EAE7E5",
  silverMid: "#B0AAA5",
  /** Graphite arena background. */
  arena: "#0A0E14",
  arenaElevated: "#11161F",
  /** @deprecated Prefer saffron — kept for transitional Share Kit aliases. */
  orange: "#FF9933",
  orangeHover: "#E8881C",
  orangeHighlight: "#FFB366",
} as const;
