// Homepage live tournament showcase — app orchestration only.
// Reads published listings through the public tournament reader.

import { TournamentShowcaseView } from "@/components/marketing/tournament-showcase";
import type { PublicTournamentCard } from "@/features/tournaments/domain/public-card";
import { TournamentDirectoryValidationError } from "@/features/tournaments/domain/public-card";
import { searchTournaments } from "@/features/tournaments/server/tournament-reader";
import { createClient } from "@/lib/supabase/server";

const HOME_SHOWCASE_LIMIT = 6;

export async function HomeTournamentShowcase() {
  let cards: PublicTournamentCard[] = [];
  let loadFailed = false;
  try {
    const client = await createClient();
    const upcoming = await searchTournaments(client, {
      limit: HOME_SHOWCASE_LIMIT,
      offset: 0,
      status: "upcoming",
    });
    if (upcoming.length > 0) {
      cards = upcoming;
    } else {
      cards = await searchTournaments(client, {
        limit: HOME_SHOWCASE_LIMIT,
        offset: 0,
      });
    }
  } catch (error) {
    if (!(error instanceof TournamentDirectoryValidationError)) {
      loadFailed = true;
    }
    cards = [];
  }

  return <TournamentShowcaseView cards={cards} loadFailed={loadFailed} />;
}

export function HomeTournamentShowcaseFallback() {
  return <TournamentShowcaseView cards={[]} />;
}
