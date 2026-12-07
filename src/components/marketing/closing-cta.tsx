// Homepage closing CTA (P25.1). Competition-led, honest.

import { MarketingCTA } from "./cta-button";

export function ClosingCTA({
  title = "Ready to enter the arena?",
  copy = "Start building your competitive presence with FRAGIX.",
}: {
  title?: string;
  copy?: string;
}) {
  return (
    <div className="bg-paper text-ink-900 w-full">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 text-center sm:px-6 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-3xl">
          <p
            aria-hidden="true"
            className="font-display text-accent-600 text-sm font-extrabold tracking-[0.2em] uppercase"
          >
            Join FRAGIX
          </p>
          <h2 className="font-display mt-4 text-3xl font-extrabold tracking-tight uppercase sm:text-4xl">
            {title}
          </h2>
          <p className="text-ink-600 mx-auto mt-4 max-w-xl text-base leading-relaxed">{copy}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <MarketingCTA href={"/signup?intent=player" as "/signup"}>
              Join FRAGIX as a player
            </MarketingCTA>
            <MarketingCTA
              href={"/signup?intent=organiser&next=%2Fonboarding%2Forganiser" as "/signup"}
              variant="ghost-on-light"
            >
              Organise a tournament
            </MarketingCTA>
          </div>
        </div>
      </div>
    </div>
  );
}
