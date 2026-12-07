import type { PublicPlayerCard } from "@/features/player-profile/domain/directory";
import { PlayerAvatar } from "./player-avatar";

function valueOrNotSpecified(value: string | null): string {
  return value === null || value.trim() === "" ? "Not specified" : value;
}

/**
 * Public profile body — Competitive Arena webpage composition (P19).
 * Renders ONLY frozen projection fields; empty fields get an explicit
 * placeholder. Separate presentation from the fixed 1080×1080 Share Kit PNG.
 */
export function ProfileSections({
  card,
  ownershipReviewed = false,
  ownershipLabel = null,
}: {
  card: PublicPlayerCard;
  /** From separate public reader — never from frozen 12-field projection. */
  ownershipReviewed?: boolean | undefined;
  ownershipLabel?: string | null | undefined;
}) {
  const attrs: { label: string; value: string; accent?: boolean }[] = [
    { label: "In-game name", value: card.ign },
    {
      label: "Primary role",
      value: valueOrNotSpecified(card.primary_role),
      accent: Boolean(card.primary_role),
    },
    { label: "Region", value: valueOrNotSpecified(card.region_code) },
    {
      label: "Availability",
      value:
        card.availability.length > 0 ? card.availability.join(", ") : "Not specified",
    },
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6 sm:gap-8">
      <section
        aria-labelledby="profile-heading"
        className="relative overflow-hidden rounded-[4px] border border-arena-line bg-arena-900"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(200,16,46,0.14),transparent_55%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[10px] border border-white/10 max-sm:inset-2"
        />

        <div className="relative p-4 sm:p-6 md:p-8">
          <header className="mb-5 flex items-center justify-between gap-3 border-b border-arena-line pb-3 sm:mb-6">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="relative flex size-7 shrink-0 items-center justify-center rounded-[3px] border border-arena-line bg-arena-950 font-display text-xs font-bold text-paper"
                aria-hidden="true"
              >
                F
                <span className="absolute inset-x-1 bottom-0.5 h-0.5 bg-accent-600" />
              </span>
              <p className="min-w-0 font-display text-[11px] font-bold tracking-[0.12em] text-paper uppercase sm:text-xs">
                FRAGIX
                <span className="ml-2 font-sans font-medium tracking-[0.14em] text-slate-light">
                  Player Identity
                </span>
              </p>
            </div>
            <p className="hidden text-[10px] tracking-[0.12em] text-slate-light uppercase sm:block">
              Global Esports Network
            </p>
          </header>

          {/* Mobile: stacked. md+: horizontal identity hero. */}
          <div className="flex flex-col gap-5 min-[480px]:flex-row min-[480px]:items-start min-[480px]:gap-6">
            <div className="mx-auto shrink-0 min-[480px]:mx-0">
              <div className="size-28 overflow-hidden rounded-[8px] border border-arena-line bg-arena-800 sm:size-32 md:size-36 lg:size-40">
                <PlayerAvatar
                  src={card.avatar_url}
                  name={card.display_name}
                  size={160}
                  className="!size-full border-0 object-cover object-center"
                />
              </div>
            </div>

            <div className="min-w-0 flex-1 text-center min-[480px]:text-left">
              <p className="flex items-center justify-center gap-2 text-[10px] font-semibold tracking-[0.14em] text-accent-300 uppercase min-[480px]:justify-start">
                <span className="inline-block h-0.5 w-4 bg-accent-600" aria-hidden="true" />
                Player profile
              </p>
              <h1
                id="profile-heading"
                className="font-display mt-2 text-[clamp(1.75rem,6vw,3.25rem)] leading-[0.95] font-bold tracking-tight break-words text-paper uppercase"
              >
                {card.display_name}
              </h1>
              <div className="mt-2 h-0.5 w-16 bg-accent-600 max-[479px]:mx-auto" aria-hidden="true" />
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2 min-[480px]:justify-start">
                <p className="max-w-full text-sm font-medium break-all text-paper sm:text-base">
                  @{card.handle}
                </p>
                <span className="rounded-[4px] border border-arena-line px-2 py-0.5 text-[10px] tracking-[0.1em] text-slate-light uppercase">
                  {card.game_name}
                </span>
                {card.country_code !== null ? (
                  <span className="rounded-[4px] border border-arena-line px-2 py-0.5 text-[10px] tracking-[0.1em] text-slate-light uppercase">
                    {card.country_code}
                  </span>
                ) : null}
              </div>
              {ownershipReviewed && ownershipLabel ? (
                <p
                  className="mt-3 inline-flex max-w-full text-sm font-medium break-words text-success"
                  role="status"
                >
                  {ownershipLabel}
                </p>
              ) : null}
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-3 border-y border-arena-line py-4 min-[360px]:grid-cols-2 md:grid-cols-4 md:gap-4">
            {attrs.map((row) => (
              <div key={row.label} className="min-w-0">
                <dt className="text-[10px] tracking-[0.12em] text-slate-light uppercase sm:text-[11px]">
                  {row.label}
                </dt>
                <dd
                  className={`font-display mt-1 text-sm font-semibold break-words uppercase sm:text-base ${
                    row.accent ? "text-accent-300" : "text-paper"
                  } ${row.label === "Availability" ? "normal-case" : ""}`}
                >
                  {row.accent ? (
                    <span
                      className="mr-1.5 inline-block size-1.5 bg-accent-600 align-middle"
                      aria-hidden="true"
                    />
                  ) : null}
                  {row.value}
                </dd>
              </div>
            ))}
            <div className="min-w-0 min-[360px]:col-span-2 md:col-span-4">
              <dt className="text-[10px] tracking-[0.12em] text-slate-light uppercase sm:text-[11px]">
                Modes
              </dt>
              <dd className="mt-1 text-sm break-words text-steel-100">
                {card.play_modes.length > 0 ? card.play_modes.join(", ") : "Not specified"}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {card.bio !== null && card.bio.trim() !== "" ? (
        <section
          aria-labelledby="profile-bio-heading"
          className="rounded-[4px] border border-arena-line bg-arena-900 p-4 sm:p-6"
        >
          <h2
            id="profile-bio-heading"
            className="font-display text-lg font-bold tracking-tight text-paper uppercase"
          >
            About
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 break-words text-steel-100">
            {card.bio}
          </p>
        </section>
      ) : null}
    </div>
  );
}
