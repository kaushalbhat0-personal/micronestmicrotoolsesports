# P18 — Recommended Direction

## Recommendation: **C — Minimal Signature** (primary)

Ship Direction C as the default Player Identity Card V2 for Share Kit.

### Why C

1. **Collectible, not résumé.** Typography-led composition kills the current V1 vertical stack and empty right column. The card reads as an identity object at Discord/WhatsApp sizes.
2. **Name is the product.** Display name remains the strongest element; avatar is a signature stamp — matches “avatar important without overpowering the name.”
3. **Privacy-safe chrome.** Fewest decorative “system” labels, so less risk of accidental verification / dossier language in production renders.
4. **Implementation fit.** Maps cleanly onto canvas/Share Kit: header → hero type + portrait → compact field row → footer. Fewer nested panels than B; less aggressive portrait dependency than A.
5. **Brand lock.** Oswald + charcoal + single crimson rule is unmistakably Competitive Arena without neon or cyberpunk clutter.

### When to use A or B

| Direction | Use when |
|---|---|
| **A Competitive Hero** | Marketing / campaign surfaces where a strong illustrative portrait is guaranteed and aggression is desired. |
| **B Tactical Identity** | Dense “intel” presentations (e.g. roster packets) where a 2×2 grid aids scanning. |
| **C Minimal Signature** | **Default share PNG** from Identity Studio / public profile. |

### Production notes

- Prefer privacy-locked Stitch references + `truth-c-minimal-signature.html` as the visual source of truth.
- Keep Share Kit disclaimer branch: non-reviewed uses the standard share disclaimer; reviewed ownership may swap eyebrow/disclaimer copy per existing `buildPlayerShareSpec` rules — still never invent verification UI on the card chrome.
- Omit empty fields (role / region / play modes / availability) rather than rendering blank modules.
