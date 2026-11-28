// P24 — read-only platform directories for super-admins.
// Safe public-facing attributes only. No BGMI IDs, evidence, emails, or
// private profile fields. requireSuperAdmin → service-role after gate.

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { createAdminClient } from "@/server/supabase-admin";

const pageSchema = z.object({
  page: z.coerce.number().int().min(1).max(500).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(25),
});

export interface AdminPlayerRow {
  handle: string;
  displayName: string;
  countryCode: string | null;
  isDiscoverable: boolean;
  createdAt: string;
}

export interface AdminTeamRow {
  slug: string;
  name: string;
  gameKey: string;
  regionCode: string;
  recruiting: boolean;
  isPublic: boolean;
  lifecycleStatus: string;
  createdAt: string;
}

export interface AdminOrganiserRow {
  slug: string;
  name: string;
  regionCode: string;
  organizerType: string;
  trustState: string;
  isPublic: boolean;
  createdAt: string;
}

export interface AdminTournamentRow {
  slug: string;
  title: string;
  gameKey: string;
  regionCode: string;
  lifecycle: string;
  startsAt: string;
  organizerName: string;
  createdAt: string;
}

export interface DirectoryPage<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
}

function parsePage(raw: { page?: string | number | undefined; pageSize?: string | number | undefined }) {
  return pageSchema.parse({
    page: raw.page ?? 1,
    pageSize: raw.pageSize ?? 25,
  });
}

export async function listAdminPlayers(
  sessionClient: SupabaseClient,
  raw: { page?: string | number | undefined; pageSize?: string | number | undefined } = {},
): Promise<DirectoryPage<AdminPlayerRow>> {
  await requireSuperAdmin(sessionClient);
  const params = parsePage(raw);
  const admin = createAdminClient();
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;

  const { data, error, count } = await admin
    .from("player_profiles")
    .select("handle,display_name,country_code,is_discoverable,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error("Could not load players.");
  }

  return {
    rows: (data ?? []).map((row) => {
      const r = row as {
        handle: string;
        display_name: string;
        country_code: string | null;
        is_discoverable: boolean;
        created_at: string;
      };
      return {
        handle: r.handle,
        displayName: r.display_name,
        countryCode: r.country_code,
        isDiscoverable: r.is_discoverable,
        createdAt: r.created_at,
      };
    }),
    total: count ?? 0,
    page: params.page,
    pageSize: params.pageSize,
  };
}

export async function listAdminTeams(
  sessionClient: SupabaseClient,
  raw: { page?: string | number | undefined; pageSize?: string | number | undefined } = {},
): Promise<DirectoryPage<AdminTeamRow>> {
  await requireSuperAdmin(sessionClient);
  const params = parsePage(raw);
  const admin = createAdminClient();
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;

  const { data, error, count } = await admin
    .from("teams")
    .select("slug,name,game_key,region_code,recruiting,is_public,lifecycle_status,created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error("Could not load teams.");
  }

  return {
    rows: (data ?? []).map((row) => {
      const r = row as {
        slug: string;
        name: string;
        game_key: string;
        region_code: string;
        recruiting: boolean;
        is_public: boolean;
        lifecycle_status: string;
        created_at: string;
      };
      return {
        slug: r.slug,
        name: r.name,
        gameKey: r.game_key,
        regionCode: r.region_code,
        recruiting: r.recruiting,
        isPublic: r.is_public,
        lifecycleStatus: r.lifecycle_status,
        createdAt: r.created_at,
      };
    }),
    total: count ?? 0,
    page: params.page,
    pageSize: params.pageSize,
  };
}

export async function listAdminOrganisers(
  sessionClient: SupabaseClient,
  raw: { page?: string | number | undefined; pageSize?: string | number | undefined } = {},
): Promise<DirectoryPage<AdminOrganiserRow>> {
  await requireSuperAdmin(sessionClient);
  const params = parsePage(raw);
  const admin = createAdminClient();
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;

  const { data, error, count } = await admin
    .from("organizers")
    .select("slug,name,region_code,organizer_type,trust_state,is_public,created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error("Could not load organisers.");
  }

  return {
    rows: (data ?? []).map((row) => {
      const r = row as {
        slug: string;
        name: string;
        region_code: string;
        organizer_type: string;
        trust_state: string;
        is_public: boolean;
        created_at: string;
      };
      return {
        slug: r.slug,
        name: r.name,
        regionCode: r.region_code,
        organizerType: r.organizer_type,
        trustState: r.trust_state,
        isPublic: r.is_public,
        createdAt: r.created_at,
      };
    }),
    total: count ?? 0,
    page: params.page,
    pageSize: params.pageSize,
  };
}

export async function listAdminTournaments(
  sessionClient: SupabaseClient,
  raw: { page?: string | number | undefined; pageSize?: string | number | undefined } = {},
): Promise<DirectoryPage<AdminTournamentRow>> {
  await requireSuperAdmin(sessionClient);
  const params = parsePage(raw);
  const admin = createAdminClient();
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;

  const { data, error, count } = await admin
    .from("tournaments")
    .select("slug,title,game_key,region_code,lifecycle,starts_at,organizer_name,created_at", {
      count: "exact",
    })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error("Could not load tournaments.");
  }

  return {
    rows: (data ?? []).map((row) => {
      const r = row as {
        slug: string;
        title: string;
        game_key: string;
        region_code: string;
        lifecycle: string;
        starts_at: string;
        organizer_name: string;
        created_at: string;
      };
      return {
        slug: r.slug,
        title: r.title,
        gameKey: r.game_key,
        regionCode: r.region_code,
        lifecycle: r.lifecycle,
        startsAt: r.starts_at,
        organizerName: r.organizer_name,
        createdAt: r.created_at,
      };
    }),
    total: count ?? 0,
    page: params.page,
    pageSize: params.pageSize,
  };
}
