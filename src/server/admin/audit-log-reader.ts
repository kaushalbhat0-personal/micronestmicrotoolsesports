// P24 — append-only admin_audit_logs reader.
// Gate: requireSuperAdmin(session). Read: service-role AFTER gate (table has
// no authenticated SELECT policy by design). Never mutates. Projects
// before/after through safeAuditProjection helpers. Strips known private keys.

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSuperAdmin } from "@/lib/auth/require-super-admin";
import { projectAuditRecord } from "@/server/admin/audit";
import { createAdminClient } from "@/server/supabase-admin";

const PRIVATE_METADATA_KEYS = [
  "claimed_game_user_id",
  "game_user_id",
  "bgmi_player_id",
  "storage_path",
  "storage_bucket",
  "evidence_path",
  "sha256",
] as const;

export interface SafeAuditLogEntry {
  id: string;
  action: string;
  targetType: string;
  targetId: string | null;
  actorUserId: string | null;
  reason: string | null;
  createdAt: string;
  afterEntries: ReadonlyArray<{ key: string; text: string }>;
  beforeEntries: ReadonlyArray<{ key: string; text: string }>;
}

export interface AuditLogPage {
  entries: SafeAuditLogEntry[];
  total: number;
  page: number;
  pageSize: number;
}

const pageSchema = z.coerce.number().int().min(1).max(500);
const pageSizeSchema = z.coerce.number().int().min(1).max(50);
const actionSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z_]+(\.[a-z_]+)?$/);

function scrubRecord(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const lower = key.toLowerCase();
    if (PRIVATE_METADATA_KEYS.some((k) => lower.includes(k))) {
      continue;
    }
    out[key] = value;
  }
  return out;
}

/** Exported for unit tests — strips private keys before projection. */
export function scrubAuditMetadata(raw: unknown): Record<string, unknown> {
  return scrubRecord(raw);
}

export function parseAuditLogListParams(input: {
  page?: string | number | undefined;
  pageSize?: string | number | undefined;
  action?: string | undefined;
}): { page: number; pageSize: number; action?: string | undefined } {
  const page = pageSchema.parse(input.page ?? 1);
  const pageSize = pageSizeSchema.parse(input.pageSize ?? 25);
  const trimmed = typeof input.action === "string" ? input.action.trim() : "";
  if (trimmed.length === 0) {
    return { page, pageSize };
  }
  return { page, pageSize, action: actionSchema.parse(trimmed) };
}

export async function listAdminAuditLogs(
  sessionClient: SupabaseClient,
  rawParams: {
    page?: string | number | undefined;
    pageSize?: string | number | undefined;
    action?: string | undefined;
  } = {},
): Promise<AuditLogPage> {
  await requireSuperAdmin(sessionClient);
  const params = parseAuditLogListParams(rawParams);
  const admin = createAdminClient();
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;

  let query = admin
    .from("admin_audit_logs")
    .select(
      "id,actor_user_id,action,target_type,target_id,reason,before_state,after_state,created_at",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params.action) {
    query = query.eq("action", params.action);
  }

  const { data, error, count } = await query;
  if (error) {
    throw new Error("Could not load activity logs.");
  }

  const entries: SafeAuditLogEntry[] = (data ?? []).map((row) => {
    const record = row as {
      id: string;
      actor_user_id: string | null;
      action: string;
      target_type: string;
      target_id: string | null;
      reason: string | null;
      before_state: unknown;
      after_state: unknown;
      created_at: string;
    };
    const before = projectAuditRecord(scrubRecord(record.before_state));
    const after = projectAuditRecord(scrubRecord(record.after_state));
    return {
      id: record.id,
      action: record.action,
      targetType: record.target_type,
      targetId: record.target_id,
      actorUserId: record.actor_user_id,
      reason: record.reason,
      createdAt: record.created_at,
      beforeEntries: before.entries,
      afterEntries: after.entries,
    };
  });

  return {
    entries,
    total: count ?? entries.length,
    page: params.page,
    pageSize: params.pageSize,
  };
}
