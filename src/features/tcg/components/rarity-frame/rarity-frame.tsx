import { cn } from "@/lib/cn";
import {
  getRarityVisual,
  type TcgRarity,
  TCG_RARITIES,
  TCG_RARITY_VISUALS,
} from "../../domain/rarity";

export function RarityTag({
  rarity,
  className,
}: {
  rarity: TcgRarity;
  className?: string | undefined;
}) {
  const visual = getRarityVisual(rarity);
  return (
    <span
      className={cn("tcg-card__rarity", className)}
      aria-label={`Rarity: ${visual.label}. Cosmetic only.`}
    >
      {visual.label}
    </span>
  );
}

export function RarityComparisonStrip({
  className,
}: {
  className?: string | undefined;
}) {
  return (
    <div
      className={cn("tcg-rarity-row", className)}
      role="list"
      aria-label="Six-tier rarity language. Not verification, skill, or blockchain."
    >
      {TCG_RARITIES.map((id) => {
        const visual = TCG_RARITY_VISUALS[id];
        return (
          <div key={id} className="tcg-rarity-swatch" role="listitem">
            <div
              className={cn(
                "tcg-rarity-swatch__chip",
                `tcg-rarity-swatch__chip--${id}`,
              )}
              aria-hidden
            />
            <div className="tcg-rarity-swatch__lab">{visual.label}</div>
            <div className="tcg-rarity-swatch__note">{visual.note}</div>
          </div>
        );
      })}
    </div>
  );
}
