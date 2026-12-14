import { FragixLogo } from "@/components/brand/fragix-logo";
import { cn } from "@/lib/cn";
import { gameTypeChipLabel } from "../../domain/card-family";
import {
  gameCardShowsCombatRail,
  type GameCardViewModel,
} from "../../domain/game-card";
import { TCG_MOCK_CAPTION } from "../../domain/mock-caption";
import { getRarityVisual } from "../../domain/rarity";
import { RarityTag } from "../rarity-frame/rarity-frame";
import "../../styles/tcg-card.css";

export type GameCardProps = {
  readonly card: GameCardViewModel;
  readonly className?: string | undefined;
  readonly showMockCaption?: boolean | undefined;
};

export function GameCard({
  card,
  className,
  showMockCaption = true,
}: GameCardProps) {
  const rarity = getRarityVisual(card.rarity);
  const showStats = gameCardShowsCombatRail(card);

  return (
    <article
      className={cn(
        "tcg-root tcg-card tcg-card--game",
        `tcg-card--${card.cardType}`,
        rarity.className,
        className,
      )}
      aria-label={`FRAGIX game card ${card.name}, type ${gameTypeChipLabel(card.cardType)}, rarity ${rarity.label}. Fictional mockup with placeholder gameplay values.`}
    >
      <div className="tcg-card__art">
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
          aria-label={`Card cost placeholder ${card.cost}`}
        >
          {card.cost}
        </div>
        <div className="tcg-card__brand">
          <FragixLogo size="xs" alt="" className="tcg-card__brand-mark" />
          <span className="tcg-card__brand-text">Fragix TCG</span>
        </div>
        <span className="tcg-card__chip">{gameTypeChipLabel(card.cardType)}</span>
        <RarityTag rarity={card.rarity} />
      </div>
      <div className="tcg-card__lower">
        <div className="tcg-card__nameplate">
          <h3 className="tcg-card__name">{card.name}</h3>
          <span className="tcg-card__sub">{card.roleOrSubtype}</span>
        </div>
        <div className="tcg-card__ability">
          <div className="tcg-card__ability-icon" aria-hidden>
            ◆
          </div>
          <div>
            <p className="tcg-card__ability-title">{card.abilityName}</p>
            <p className="tcg-card__ability-text">{card.abilityText}</p>
          </div>
        </div>
        {showStats ? (
          <div
            className="tcg-card__stats"
            aria-label="Placeholder combat values. Not final rules."
          >
            <div className="tcg-card__stat tcg-card__stat--atk">
              <div className="tcg-card__stat-k">ATK</div>
              <div className="tcg-card__stat-v">{card.atk ?? "—"}</div>
            </div>
            <div className="tcg-card__stat tcg-card__stat--def">
              <div className="tcg-card__stat-k">DEF</div>
              <div className="tcg-card__stat-v">{card.def ?? "—"}</div>
            </div>
            <div className="tcg-card__stat tcg-card__stat--hp">
              <div className="tcg-card__stat-k">HP</div>
              <div className="tcg-card__stat-v">{card.hp ?? "—"}</div>
            </div>
          </div>
        ) : null}
        <div className="tcg-card__meta">
          <span>
            {[card.collectionNumber, card.faction].filter(Boolean).join(" · ")}
          </span>
          <span>{card.seriesLabel ?? "Series"}</span>
        </div>
        {showMockCaption ? (
          <p className="tcg-card__mock">{TCG_MOCK_CAPTION}</p>
        ) : null}
      </div>
    </article>
  );
}
