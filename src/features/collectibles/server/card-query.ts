import type { SupabaseClient } from "@supabase/supabase-js";
import {
  COLLECTIBLE_PORTRAIT_PLACEHOLDER,
  splitHighlights,
  type CollectibleCardViewModel,
} from "../domain/card-model";
import type { HistoricalPlayerStatus } from "../domain/types";

export type HistoricalAdminRow = {
  historicalPlayerId: string;
  subjectId: string;
  slug: string;
  displayName: string;
  realName: string | null;
  status: HistoricalPlayerStatus;
  verificationState: string;
  primaryGameKey: string | null;
  eraLabel: string | null;
  proposedRarityTier: string | null;
  signatureCardTitle: string | null;
  currentOrLastTeam: string | null;
  primaryRole: string | null;
  shortBio: string | null;
  updatedAt: string;
  claimCount: number;
  unverifiedClaimCount: number;
  openDuplicateReviews: number;
  likenessApprovedCount: number;
};

type HpRow = {
  id: string;
  display_name: string;
  real_name: string | null;
  status: HistoricalPlayerStatus;
  verification_state: string;
  primary_game_key: string | null;
  era_label: string | null;
  proposed_rarity_tier: string | null;
  signature_card_title: string | null;
  current_or_last_team: string | null;
  primary_role: string | null;
  short_bio: string | null;
  updated_at: string;
  collectible_subjects:
    | { id: string; slug: string; status: string }
    | { id: string; slug: string; status: string }[]
    | null;
};

function subjectOf(row: HpRow): { id: string; slug: string } | null {
  const s = row.collectible_subjects;
  if (!s) return null;
  const one = Array.isArray(s) ? s[0] : s;
  return one ? { id: one.id, slug: one.slug } : null;
}

export async function listHistoricalAdminRows(
  client: SupabaseClient,
): Promise<HistoricalAdminRow[]> {
  const { data, error } = await client
    .from("historical_players")
    .select(
      `
      id,
      display_name,
      real_name,
      status,
      verification_state,
      primary_game_key,
      era_label,
      proposed_rarity_tier,
      signature_card_title,
      current_or_last_team,
      primary_role,
      short_bio,
      updated_at,
      collectible_subjects!inner ( id, slug, status )
    `,
    )
    .order("display_name", { ascending: true })
    .limit(200);

  if (error) throw error;
  const rows = (data ?? []) as unknown as HpRow[];

  const ids = rows.map((r) => r.id);
  const claimCounts = new Map<string, { total: number; unverified: number }>();
  const likenessCounts = new Map<string, number>();
  const dupCounts = new Map<string, number>();

  if (ids.length > 0) {
    const { data: claims } = await client
      .from("historical_player_achievement_claims")
      .select("historical_player_id, verification_state")
      .in("historical_player_id", ids);
    for (const c of claims ?? []) {
      const id = c.historical_player_id as string;
      const cur = claimCounts.get(id) ?? { total: 0, unverified: 0 };
      cur.total += 1;
      if (c.verification_state === "imported_unverified") cur.unverified += 1;
      claimCounts.set(id, cur);
    }

    const subjectIds = rows
      .map((r) => subjectOf(r)?.id)
      .filter((x): x is string => Boolean(x));
    if (subjectIds.length > 0) {
      const { data: perms } = await client
        .from("likeness_permissions")
        .select("subject_id, status")
        .in("subject_id", subjectIds)
        .eq("status", "approved");
      for (const p of perms ?? []) {
        const sid = p.subject_id as string;
        likenessCounts.set(sid, (likenessCounts.get(sid) ?? 0) + 1);
      }
    }

    const { data: dups } = await client
      .from("collectible_duplicate_reviews")
      .select("existing_historical_player_id, status")
      .in("existing_historical_player_id", ids)
      .eq("status", "open");
    for (const d of dups ?? []) {
      const id = d.existing_historical_player_id as string;
      dupCounts.set(id, (dupCounts.get(id) ?? 0) + 1);
    }
  }

  return rows
    .map((r) => {
      const sub = subjectOf(r);
      if (!sub) return null;
      const claims = claimCounts.get(r.id) ?? { total: 0, unverified: 0 };
      return {
        historicalPlayerId: r.id,
        subjectId: sub.id,
        slug: sub.slug,
        displayName: r.display_name,
        realName: r.real_name,
        status: r.status,
        verificationState: r.verification_state,
        primaryGameKey: r.primary_game_key,
        eraLabel: r.era_label,
        proposedRarityTier: r.proposed_rarity_tier,
        signatureCardTitle: r.signature_card_title,
        currentOrLastTeam: r.current_or_last_team,
        primaryRole: r.primary_role,
        shortBio: r.short_bio,
        updatedAt: r.updated_at,
        claimCount: claims.total,
        unverifiedClaimCount: claims.unverified,
        openDuplicateReviews: dupCounts.get(r.id) ?? 0,
        likenessApprovedCount: likenessCounts.get(sub.id) ?? 0,
      } satisfies HistoricalAdminRow;
    })
    .filter((x): x is HistoricalAdminRow => x !== null);
}

export function toAdminPreviewCard(
  row: HistoricalAdminRow,
): CollectibleCardViewModel {
  return {
    slug: row.slug,
    ign: row.displayName,
    publicPlayerName: null,
    gameLabel: row.primaryGameKey === "bgmi" ? "BGMI / PUBG Mobile" : row.primaryGameKey ?? "Esports",
    eraLabel: row.eraLabel,
    teamLabel: row.currentOrLastTeam,
    signatureTitle: row.signatureCardTitle,
    rarityLabel: row.proposedRarityTier,
    highlights: splitHighlights(row.shortBio).map((h) => h),
    achievements: [],
    stats: [],
    portraitSrc: COLLECTIBLE_PORTRAIT_PLACEHOLDER,
    portraitAlt: `Neutral portrait placeholder for ${row.displayName}`,
    lifecycleStatus: row.status,
    verificationState: row.verificationState,
    previewMode: "admin",
    draftBanner: row.status !== "published",
  };
}

/** Public gallery: published historical + approved tribute/name permissions. */
export async function listPublicCollectibleCards(
  client: SupabaseClient,
): Promise<CollectibleCardViewModel[]> {
  const { data, error } = await client
    .from("historical_players")
    .select(
      `
      id,
      display_name,
      status,
      verification_state,
      primary_game_key,
      era_label,
      proposed_rarity_tier,
      signature_card_title,
      current_or_last_team,
      short_bio,
      collectible_subjects!inner ( id, slug, status )
    `,
    )
    .eq("status", "published")
    .limit(200);

  if (error) throw error;
  const rows = (data ?? []) as unknown as HpRow[];
  const out: CollectibleCardViewModel[] = [];

  for (const r of rows) {
    const sub = subjectOf(r);
    if (!sub) continue;

    const { data: perms } = await client
      .from("likeness_permissions")
      .select("scope, status, expires_at, revoked_at")
      .eq("subject_id", sub.id)
      .eq("status", "approved");

    const active = (perms ?? []).filter((p) => {
      if (p.revoked_at) return false;
      if (p.expires_at && new Date(p.expires_at as string) <= new Date()) {
        return false;
      }
      return true;
    });
    const scopes = new Set(active.map((p) => p.scope as string));
    if (!scopes.has("name") || !scopes.has("tribute_publication")) continue;

    const { data: claims } = await client
      .from("historical_player_achievement_claims")
      .select("claim_text, verification_state")
      .eq("historical_player_id", r.id)
      .eq("verification_state", "verified")
      .limit(6);

    out.push({
      slug: sub.slug,
      ign: r.display_name,
      publicPlayerName: null,
      gameLabel:
        r.primary_game_key === "bgmi"
          ? "BGMI / PUBG Mobile"
          : r.primary_game_key ?? "Esports",
      eraLabel: r.era_label,
      teamLabel: r.current_or_last_team,
      signatureTitle: r.signature_card_title,
      rarityLabel: r.proposed_rarity_tier,
      highlights: splitHighlights(r.short_bio),
      achievements: (claims ?? [])
        .map((c) => String(c.claim_text ?? ""))
        .filter(Boolean),
      stats: [],
      portraitSrc: COLLECTIBLE_PORTRAIT_PLACEHOLDER,
      portraitAlt: `Collectible portrait placeholder for ${r.display_name}`,
      lifecycleStatus: r.status,
      verificationState: r.verification_state,
      previewMode: "public",
      draftBanner: false,
    });
  }

  return out;
}
