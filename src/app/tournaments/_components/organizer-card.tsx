// Organizer identity card (P3 + P9 + P27.1). Presents the public organizer
// reference — kind label, name, and an honest trust note. Confirmed
// organiser trust is not tournament endorsement.
//
// P9: when the organizer reference carries a public slug (an organizer
// profile exists in the registry), the name links to /organizers/[slug].
// A null slug (unlisted organizer) renders plain text — never a broken
// link, never a fabricated profile. The denormalized name here is display
// only and is never treated as proof of identity.

import Link from "next/link";
import { organizerKindLabel, organizerTrustNote } from "@/features/tournaments/domain/organizer";
import type { PublicTournamentCard } from "@/features/tournaments/domain/public-card";

export function OrganizerCard({ organizer }: { organizer: PublicTournamentCard["organizer"] }) {
  return (
    <section
      aria-labelledby="tournament-organizer-heading"
      className="rounded-lg border border-slate-200 bg-white p-4"
    >
      <h2 id="tournament-organizer-heading" className="text-lg font-semibold">
        Organizer
      </h2>
      <p className="mt-2 text-sm font-medium">
        {organizer.slug !== null ? (
          <Link
            href={`/organizers/${organizer.slug}`}
            className="rounded underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            {organizer.name}
          </Link>
        ) : (
          organizer.name
        )}{" "}
        <span className="font-normal text-slate-500">({organizerKindLabel(organizer.kind)})</span>
      </p>
      <p className="mt-1 text-xs text-slate-500">{organizerTrustNote(organizer.verified)}</p>
    </section>
  );
}
