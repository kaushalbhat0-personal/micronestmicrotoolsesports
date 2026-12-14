import type { ReactNode } from "react";
import { CardBack } from "../card-back/card-back";
import { CollectionCardThumbnail } from "../collection-card-thumbnail/collection-card-thumbnail";
import { GameCard } from "../game-card/game-card";
import { IdentityCard } from "../identity-card/identity-card";
import { RarityComparisonStrip } from "../rarity-frame/rarity-frame";
import { TCG_MOCK_CAPTION } from "../../domain/mock-caption";
import { GAME_CARD_FIXTURES } from "../../fixtures/game-cards";
import { IDENTITY_CARD_FIXTURES } from "../../fixtures/identity-cards";
import { TCG_RARITIES, TCG_RARITY_VISUALS } from "../../domain/rarity";
import "../../styles/tcg-card.css";

function Stage({
  title,
  dims,
  children,
}: {
  title: string;
  dims: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0">
      <h2 className="font-display text-[0.78rem] uppercase tracking-[0.16em] text-silver-400">
        {title}
      </h2>
      <p className="mb-3 mt-1 text-[0.65rem] text-slate-light">{dims}</p>
      {children}
    </section>
  );
}

export function TcgDesignSystemShowcase() {
  const exclusiveIdentity = {
    ...IDENTITY_CARD_FIXTURES[0]!,
    rarity: "exclusive" as const,
    displayName: "Exclusive Sample",
    handle: "@exclusive_fx",
    edition: "Limited drop",
  };

  return (
    <div className="tcg-root min-h-screen bg-[#04060a] text-silver-100">
      <p className="border-b-2 border-accent-600 bg-[#1a1008] px-4 py-3 text-[0.7rem] font-bold uppercase tracking-wider text-[#ffd2a8]">
        {TCG_MOCK_CAPTION}
      </p>

      <div className="flex flex-wrap items-start gap-7 p-6">
        <h2 className="w-full border-t border-white/10 pt-2 font-display text-base uppercase tracking-[0.18em] text-white">
          Visual tokens
        </h2>
        <Stage title="Brand colour system" dims="Arena · Saffron · Silver · Navy · Green (verified only)">
          <div className="flex flex-wrap gap-3">
            {[
              ["#0A0E14", "Arena"],
              ["#FF9933", "Saffron"],
              ["#EAE7E5", "Silver"],
              ["#000080", "Navy"],
              ["#138808", "Green verified"],
              ["#2EC4B6", "Uncommon teal"],
              ["#7C3AED", "Rare violet"],
              ["#C41E3A", "Epic crimson"],
              ["#D4AF37", "Legendary gold"],
            ].map(([hex, lab]) => (
              <div key={lab} className="w-24">
                <div
                  className="mb-2 h-10 rounded-md border border-white/10"
                  style={{ background: hex }}
                />
                <div className="text-[0.65rem] text-silver-400">
                  {lab}
                  <br />
                  {hex}
                </div>
              </div>
            ))}
          </div>
        </Stage>

        <h2 className="w-full border-t border-white/10 pt-2 font-display text-base uppercase tracking-[0.18em] text-white">
          Rarity system
        </h2>
        <Stage
          title="Six-tier rarity language"
          dims="Not verification · Not skill · Not blockchain"
        >
          <RarityComparisonStrip />
          <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-silver-400">
            {TCG_RARITIES.map((id) => (
              <li key={id}>
                <span className="font-display uppercase tracking-wider text-silver-100">
                  {TCG_RARITY_VISUALS[id].label}
                </span>
                {" — "}
                {TCG_RARITY_VISUALS[id].note}
              </li>
            ))}
          </ul>
        </Stage>

        <h2 className="w-full border-t border-white/10 pt-2 font-display text-base uppercase tracking-[0.18em] text-white">
          Family A — Player Identity Cards
        </h2>
        <p className="w-full text-[0.65rem] text-slate-light">
          No ATK/DEF/HP · Identity + collection ownership only
        </p>
        {IDENTITY_CARD_FIXTURES.map((card) => (
          <Stage
            key={`${card.handle}-${card.edition}`}
            title={`Identity · ${card.edition}`}
            dims={`750×1050 · ${TCG_RARITY_VISUALS[card.rarity].label}`}
          >
            <IdentityCard card={card} />
          </Stage>
        ))}
        <Stage title="Identity · Exclusive sample" dims="750×1050 · Exclusive corners">
          <IdentityCard card={exclusiveIdentity} />
        </Stage>

        <h2 className="w-full border-t border-white/10 pt-2 font-display text-base uppercase tracking-[0.18em] text-white">
          Family B — Playable Game Cards
        </h2>
        <p className="w-full text-[0.65rem] text-slate-light">
          Placeholder combat values labelled as fictional
        </p>
        {GAME_CARD_FIXTURES.map((card) => (
          <Stage
            key={card.collectionNumber ?? card.name}
            title={`Game · ${card.cardType}`}
            dims={`750×1050 · ${TCG_RARITY_VISUALS[card.rarity].label}`}
          >
            <GameCard card={card} />
          </Stage>
        ))}

        <h2 className="w-full border-t border-white/10 pt-2 font-display text-base uppercase tracking-[0.18em] text-white">
          Card back
        </h2>
        <Stage title="Standard back" dims="750×1050 · Official logo">
          <CardBack />
        </Stage>

        <h2 className="w-full border-t border-white/10 pt-2 font-display text-base uppercase tracking-[0.18em] text-white">
          Collection · Desktop
        </h2>
        <Stage title="Thumbnail grid" dims="300×420 thumbs · rarity text captions">
          <div className="grid max-w-[980px] grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {IDENTITY_CARD_FIXTURES.slice(0, 3).map((card) => (
              <CollectionCardThumbnail key={card.handle} card={card} />
            ))}
            <CollectionCardThumbnail card={{ kind: "locked", label: "Undiscovered" }} />
            {GAME_CARD_FIXTURES.slice(0, 2).map((card) => (
              <CollectionCardThumbnail
                key={card.collectionNumber}
                card={card}
              />
            ))}
          </div>
        </Stage>

        <h2 className="w-full border-t border-white/10 pt-2 font-display text-base uppercase tracking-[0.18em] text-white">
          Collection · Mobile
        </h2>
        <Stage title="390 mock" dims="2-column · condensed">
          <div className="w-full max-w-[390px] rounded-xl border border-white/10 bg-arena-950 p-4">
            <h3 className="font-display text-lg uppercase tracking-wider text-white">
              Collection
            </h3>
            <div className="mt-3 flex gap-2 text-[0.65rem] uppercase tracking-wider">
              <span className="rounded-full border border-accent-600 px-3 py-1 text-accent-400">
                All
              </span>
              <span className="rounded-full border border-white/20 px-3 py-1 text-silver-400">
                Identity
              </span>
              <span className="rounded-full border border-white/20 px-3 py-1 text-silver-400">
                Game
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {IDENTITY_CARD_FIXTURES.slice(0, 3).map((card) => (
                <CollectionCardThumbnail key={`m-${card.handle}`} card={card} />
              ))}
              <CollectionCardThumbnail card={{ kind: "locked" }} />
            </div>
            <p className="mt-4 text-[0.6rem] uppercase tracking-wide text-accent-400">
              {TCG_MOCK_CAPTION}
            </p>
          </div>
        </Stage>
      </div>
    </div>
  );
}
