import { FragixLogo, FRAGIX_LOGO_SRC } from "@/components/brand/fragix-logo";
import { cn } from "@/lib/cn";
import { familyChipLabel } from "../../domain/card-family";
import type { IdentityCardViewModel } from "../../domain/identity-card";
import { TCG_MOCK_CAPTION } from "../../domain/mock-caption";
import { getRarityVisual } from "../../domain/rarity";
import { RarityTag } from "../rarity-frame/rarity-frame";
import "../../styles/tcg-card.css";

export type IdentityCardProps = {
  readonly card: IdentityCardViewModel;
  readonly className?: string | undefined;
  readonly showMockCaption?: boolean | undefined;
};

export function IdentityCard({
  card,
  className,
  showMockCaption = true,
}: IdentityCardProps) {
  const rarity = getRarityVisual(card.rarity);
  const gemLabel =
    typeof card.activityLevel === "number"
      ? String(card.activityLevel)
      : "—";

  return (
    <article
      className={cn(
        "tcg-root tcg-card tcg-card--identity",
        rarity.className,
        className,
      )}
      aria-label={`FRAGIX identity card for ${card.displayName}. Rarity ${rarity.label}. Fictional mockup.`}
    >
      <div className="tcg-card__art">
        {/* Native img: local fixtures + public-avatars URLs without next/image remote config. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={card.artworkSrc} alt={card.artworkAlt} />
        <span className="tcg-card__vignette" aria-hidden />
      </div>
      <div className="tcg-card__foil" aria-hidden />
      <div className="tcg-card__frame" aria-hidden />
      <div className="tcg-card__corners" aria-hidden />
      <div className="tcg-card__topbar">
        <div
          className="tcg-card__gem"
          title="Cosmetic activity level"
          aria-label={
            typeof card.activityLevel === "number"
              ? `Cosmetic activity level ${card.activityLevel}`
              : "No activity level"
          }
        >
          {gemLabel}
        </div>
        <div className="tcg-card__brand">
          <FragixLogo size="xs" alt="" className="tcg-card__brand-mark" />
          <span className="tcg-card__brand-text">Fragix TCG</span>
        </div>
        <span className="tcg-card__chip">{familyChipLabel("identity")}</span>
        <RarityTag rarity={card.rarity} />
      </div>
      <div className="tcg-card__lower">
        <div className="tcg-card__nameplate">
          <h3 className="tcg-card__name">{card.displayName}</h3>
          <span className="tcg-card__sub">{card.handle}</span>
        </div>
        <div className="tcg-card__id-grid">
          <div>
            <span className="tcg-card__label">Game</span>
            <span className="tcg-card__value">{card.game}</span>
          </div>
          <div>
            <span className="tcg-card__label">Role</span>
            <span className="tcg-card__value">{card.role}</span>
          </div>
          <div>
            <span className="tcg-card__label">Region</span>
            <span className="tcg-card__value">{card.region}</span>
          </div>
          <div>
            <span className="tcg-card__label">Edition</span>
            <span className="tcg-card__value">{card.edition}</span>
          </div>
        </div>
        <div className="tcg-card__meta">
          <span>
            {typeof card.activityLevel === "number"
              ? `Activity level ${card.activityLevel} · cosmetic`
              : (card.serialLabel ?? "Identity")}
            {card.seriesLabel ? ` · ${card.seriesLabel}` : null}
          </span>
          {card.ownershipReviewed ? (
            <span className="tcg-card__seal">
              <span className="tcg-card__seal-dot" aria-hidden />
              Ownership reviewed
            </span>
          ) : null}
          {card.curatedSeal ? (
            <span className="tcg-card__seal tcg-card__seal--curated">
              <span className="tcg-card__seal-dot" aria-hidden />
              Curated legacy
            </span>
          ) : null}
        </div>
        {showMockCaption ? (
          <p className="tcg-card__mock">{TCG_MOCK_CAPTION}</p>
        ) : null}
      </div>
      {/* Logo path kept as data attribute for audits — component uses FragixLogo. */}
      <span className="sr-only" data-fragix-logo={FRAGIX_LOGO_SRC}>
        Official FRAGIX logo unrecoloured.
      </span>
    </article>
  );
}
