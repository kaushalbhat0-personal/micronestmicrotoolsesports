// Homepage player spotlight — app orchestration only.
// Reads ownership-reviewed registry players via searchDirectory (C1A gate).
// Never uses get_player_by_handle (ownership-ungated) and never queries
// ownership tables directly.

import { VerifiedPlayerSpotlightView } from "@/components/marketing/verified-player-spotlight";
import { SPOTLIGHT_LIMIT, type SpotlightPlayer } from "@/config/player-spotlight";
import {
  DirectoryOperationError,
  DirectoryValidationError,
} from "@/features/player-profile/domain/directory";
import { searchDirectory } from "@/features/player-profile/server/directory-reader";
import { createClient } from "@/lib/supabase/server";

function toSpotlightPlayer(card: {
  handle: string;
  display_name: string;
  avatar_url: string | null;
  game_key: string;
  game_name: string;
  primary_role: string | null;
  region_code: string | null;
}): SpotlightPlayer {
  return {
    handle: card.handle,
    display_name: card.display_name,
    avatar_url: card.avatar_url,
    game_key: card.game_key,
    game_name: card.game_name,
    primary_role: card.primary_role,
    region_code: card.region_code,
  };
}

export async function HomePlayerSpotlight() {
  let players: SpotlightPlayer[] = [];
  try {
    const client = await createClient();
    const cards = await searchDirectory(client, {
      limit: SPOTLIGHT_LIMIT,
      offset: 0,
    });
    // RPC order is stable (handle ASC, game_key ASC) — not newest-first.
    players = cards.map(toSpotlightPlayer);
  } catch (error) {
    if (
      !(error instanceof DirectoryValidationError) &&
      !(error instanceof DirectoryOperationError)
    ) {
      // Fail closed to empty spotlight; do not invent demo players.
    }
    players = [];
  }

  return <VerifiedPlayerSpotlightView players={players} />;
}

export function HomePlayerSpotlightFallback() {
  return <VerifiedPlayerSpotlightView players={[]} />;
}
