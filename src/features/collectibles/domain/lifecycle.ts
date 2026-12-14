import type { HistoricalPlayerStatus } from "./types";

const ALLOWED: Record<HistoricalPlayerStatus, readonly HistoricalPlayerStatus[]> = {
  draft: ["under_review", "retired"],
  under_review: ["approved", "draft", "retired"],
  approved: ["published", "under_review", "retired"],
  published: ["retired"],
  retired: ["draft"],
};

export function canTransitionHistoricalStatus(
  from: HistoricalPlayerStatus,
  to: HistoricalPlayerStatus,
): boolean {
  return (ALLOWED[from] ?? []).includes(to);
}

export function permissionIsPubliclyEffective(input: {
  status: string;
  expiresAt: string | null;
  revokedAt: string | null;
  now?: Date;
}): boolean {
  if (input.status !== "approved") return false;
  if (input.revokedAt) return false;
  if (input.expiresAt) {
    const now = input.now ?? new Date();
    if (new Date(input.expiresAt).getTime() <= now.getTime()) return false;
  }
  return true;
}
