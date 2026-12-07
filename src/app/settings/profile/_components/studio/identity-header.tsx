import type { ProfileCompletenessMissing } from "@/features/player-profile/server/completeness";
import { studioMuted, studioPanel } from "./classes";

const MISSING_COPY: Record<ProfileCompletenessMissing, string> = {
  handle: "Add a handle.",
  display_name: "Add a display name.",
  avatar_or_bio: "Add an avatar or a bio.",
  game_profile: "Add at least one game profile.",
};

const TOTAL_CHECKS = 4;

export function IdentityHeader({
  displayName,
  handle,
  countryCode,
  avatarPublicUrl,
  complete,
  missing,
}: {
  displayName: string;
  handle: string;
  countryCode: string | null;
  avatarPublicUrl: string | null;
  complete: boolean;
  missing: ProfileCompletenessMissing[];
}) {
  const done = TOTAL_CHECKS - missing.length;
  const pct = Math.round((done / TOTAL_CHECKS) * 100);

  return (
    <header className={`${studioPanel} relative overflow-hidden`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(200,16,46,0.12),transparent_55%)]"
      />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center">
          {avatarPublicUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- public storage URL
            <img
              src={avatarPublicUrl}
              alt=""
              width={112}
              height={112}
              className="size-24 shrink-0 rounded-[8px] border border-arena-line bg-arena-800 object-cover object-center sm:size-28"
            />
          ) : (
            <div
              className="flex size-24 shrink-0 items-center justify-center rounded-[8px] border border-dashed border-arena-line bg-arena-800 font-display text-2xl font-bold text-slate-light sm:size-28"
              aria-hidden="true"
            >
              {displayName.trim().slice(0, 2).toUpperCase() || "?"}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-[0.16em] text-accent-300 uppercase">
              Identity studio
            </p>
            <h1 className="font-display mt-1 text-[clamp(1.75rem,5vw,3rem)] font-bold tracking-tight text-paper uppercase">
              Your player identity
            </h1>
            <p className={`mt-2 max-w-xl ${studioMuted}`}>
              Build your identity. Make your presence known.
            </p>
            <p className="mt-3 text-lg font-semibold break-words text-paper">{displayName}</p>
            <p className="text-sm break-words text-slate-light">
              @{handle}
              {countryCode ? (
                <>
                  <span aria-hidden="true" className="mx-2 text-arena-line">
                    ·
                  </span>
                  <span className="uppercase">{countryCode}</span>
                </>
              ) : null}
            </p>
          </div>
        </div>

        <div
          className="w-full shrink-0 rounded-[4px] border border-arena-line bg-arena-800/80 p-4 lg:max-w-xs"
          aria-labelledby="studio-completeness-heading"
        >
          <h2
            id="studio-completeness-heading"
            className="text-[11px] font-medium tracking-[0.08em] text-slate-light uppercase"
          >
            Complete your profile
          </h2>
          <p className="mt-2 font-display text-2xl font-bold text-paper uppercase">
            {complete ? "Complete" : `${done} / ${TOTAL_CHECKS}`}
          </p>
          <div
            className="mt-3 h-1.5 overflow-hidden rounded-full bg-arena-950"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Profile completion"
          >
            <div
              className="h-full bg-accent-600 transition-[width] duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <p className={`mt-2 ${studioMuted}`}>
            Completeness is not verification or competitive rank.
          </p>
          {!complete ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-warning">
              {missing.map((item) => (
                <li key={item}>{MISSING_COPY[item]}</li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </header>
  );
}
