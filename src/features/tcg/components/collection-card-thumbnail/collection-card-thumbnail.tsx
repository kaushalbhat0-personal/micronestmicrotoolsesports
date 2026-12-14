import { cn } from "@/lib/cn";
import type { GameCardViewModel } from "../../domain/game-card";
import type { IdentityCardViewModel } from "../../domain/identity-card";
import { getRarityVisual, type TcgRarity } from "../../domain/rarity";
import "../../styles/tcg-card.css";

export type LockedCollectionSlot = {
  readonly kind: "locked";
  readonly label?: string | undefined;
};

export type CollectionThumbCard =
  | IdentityCardViewModel
  | GameCardViewModel
  | LockedCollectionSlot;

function isLockedSlot(card: CollectionThumbCard): card is LockedCollectionSlot {
  return "kind" in card && card.kind === "locked";
}

function titleOf(card: IdentityCardViewModel | GameCardViewModel): string {
  return card.family === "identity" ? card.displayName : card.name;
}

function gemOf(card: IdentityCardViewModel | GameCardViewModel): string {
  if (card.family === "identity") {
    return typeof card.activityLevel === "number"
      ? String(card.activityLevel)
      : "—";
  }
  return String(card.cost);
}

function rarityCaptionClass(rarity: TcgRarity): string {
  if (rarity === "common") {
    return "";
  }
  return `tcg-thumb-caption__rarity--${rarity}`;
}

export function CollectionCardThumbnail({
  card,
  className,
}: {
  readonly card: CollectionThumbCard;
  readonly className?: string | undefined;
}) {
  if (isLockedSlot(card)) {
    return (
      <div className={cn("tcg-root", className)}>
        <div
          className="tcg-card tcg-card--thumb"
          style={{
            display: "grid",
            placeItems: "center",
            background: "#0a0e14",
            border: "1px solid rgba(255,255,255,0.12)",
          }}
          aria-label="Locked or undiscovered card slot"
        >
          <span
            style={{
              fontFamily: "var(--tcg-font-d)",
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "#7a828e",
              fontSize: 12,
            }}
          >
            {card.label ?? "Locked"}
          </span>
        </div>
      </div>
    );
  }

  const rarity = getRarityVisual(card.rarity);
  const title = titleOf(card);

  return (
    <figure className={cn("tcg-root", className)}>
      <article
        className={cn(
          "tcg-card tcg-card--thumb",
          card.family === "identity" ? "tcg-card--identity" : "tcg-card--game",
          rarity.className,
        )}
        aria-label={`${title}. ${rarity.label}. Thumbnail.`}
      >
        <div className="tcg-card__art">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card.artworkSrc} alt="" />
          <span className="tcg-card__vignette" aria-hidden />
        </div>
        <div className="tcg-card__frame" aria-hidden />
        <div className="tcg-card__topbar">
          <div className="tcg-card__gem" aria-hidden>
            {gemOf(card)}
          </div>
        </div>
        <div className="tcg-card__lower">
          <div className="tcg-card__nameplate">
            <h3 className="tcg-card__name">{title}</h3>
          </div>
        </div>
      </article>
      <figcaption className="tcg-thumb-caption">
        {title}
        <span
          className={cn(
            "tcg-thumb-caption__rarity",
            rarityCaptionClass(card.rarity),
          )}
        >
          {rarity.label}
        </span>
      </figcaption>
    </figure>
  );
}
