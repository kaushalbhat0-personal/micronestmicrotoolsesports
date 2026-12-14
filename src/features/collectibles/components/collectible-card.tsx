import { FragixLogo } from "@/components/brand/fragix-logo";
import { cn } from "@/lib/cn";
import type { CollectibleCardViewModel } from "../domain/card-model";
import "../styles/collectible-card.css";

export type CollectibleCardProps = {
  readonly card: CollectibleCardViewModel;
  readonly className?: string | undefined;
  readonly size?: "md" | "lg" | undefined;
};

export function CollectibleCard({
  card,
  className,
  size = "md",
}: CollectibleCardProps) {
  const banner =
    card.draftBanner || card.previewMode === "admin"
      ? `Draft · ${card.verificationState.split("_").join(" ")}`
      : null;

  return (
    <article
      className={cn(
        "cx-root cx-card",
        size === "lg" && "cx-card--lg",
        className,
      )}
      aria-label={`FRAGIX collectible card for ${card.ign}${banner ? `, ${banner}` : ""}`}
    >
      <div className="cx-card__frame" aria-hidden />
      {banner ? <span className="cx-card__banner">{banner}</span> : null}
      <div className="cx-card__art">
        {/* Local SVG placeholder — replaceable without redesign. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card.portraitSrc} alt={card.portraitAlt} />
      </div>
      <div className="cx-card__top">
        <div className="cx-card__brand">
          <FragixLogo size="xs" alt="" />
          <span>Fragix</span>
        </div>
        {card.rarityLabel ? (
          <span className="cx-card__rarity">{card.rarityLabel}</span>
        ) : (
          <span className="cx-card__rarity">Editorial</span>
        )}
      </div>
      <div className="cx-card__body">
        <h3 className="cx-card__ign">{card.ign}</h3>
        {card.publicPlayerName ? (
          <p className="cx-card__title">{card.publicPlayerName}</p>
        ) : null}
        {card.signatureTitle ? (
          <p className="cx-card__title">{card.signatureTitle}</p>
        ) : null}
        <div className="cx-card__meta">
          <div>
            <span className="cx-card__label">Game</span>
            <span className="cx-card__value">{card.gameLabel}</span>
          </div>
          <div>
            <span className="cx-card__label">Era</span>
            <span className="cx-card__value">{card.eraLabel ?? "—"}</span>
          </div>
          <div>
            <span className="cx-card__label">Team</span>
            <span className="cx-card__value">{card.teamLabel ?? "—"}</span>
          </div>
          <div>
            <span className="cx-card__label">Status</span>
            <span className="cx-card__value">{card.lifecycleStatus}</span>
          </div>
        </div>
        {card.highlights.length > 0 ? (
          <ul className="cx-card__list">
            {card.highlights.slice(0, 3).map((h) => (
              <li key={h}>
                {card.previewMode === "admin" ? `${h} (unverified)` : h}
              </li>
            ))}
          </ul>
        ) : null}
        {card.achievements.length > 0 ? (
          <ul className="cx-card__list">
            {card.achievements.map((a) => (
              <li key={a} className="cx-card__verified">
                {a}
              </li>
            ))}
          </ul>
        ) : null}
        {card.stats.map((s) => (
          <p key={s.label} className="cx-card__title">
            {s.label}: {s.value}
            {s.approximate ? " (approx.)" : ""}
          </p>
        ))}
      </div>
    </article>
  );
}
