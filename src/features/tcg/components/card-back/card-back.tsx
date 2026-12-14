import { FragixLogo } from "@/components/brand/fragix-logo";
import { cn } from "@/lib/cn";
import { TCG_FIXTURE_ART } from "../../fixtures/artwork";
import "../../styles/tcg-card.css";

export type CardBackProps = {
  readonly className?: string | undefined;
  readonly artworkSrc?: string | undefined;
};

export function CardBack({
  className,
  artworkSrc = TCG_FIXTURE_ART.cardBack,
}: CardBackProps) {
  return (
    <div
      className={cn("tcg-root tcg-back", className)}
      role="img"
      aria-label="FRAGIX TCG card back. Official logo unrecoloured."
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={artworkSrc} alt="" className="h-full w-full object-cover" />
      <div className="tcg-back__overlay">
        <FragixLogo size="md" alt="" />
        <p className="tcg-back__label">Fragix TCG</p>
      </div>
    </div>
  );
}
