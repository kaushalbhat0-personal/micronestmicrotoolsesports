import { z } from "zod";
import {
  HISTORICAL_PLAYER_STATUSES,
  LIKENESS_PERMISSION_STATUSES,
  LIKENESS_SCOPES,
  PERMITTED_CHANNELS,
} from "../domain/types";

export const createHistoricalPlayerSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .min(3)
    .max(64),
  shortBio: z.string().trim().max(500).optional().nullable(),
  primaryGameKey: z.string().trim().min(2).max(24).optional().nullable(),
  knownAs: z.array(z.string().trim().min(1).max(80)).max(12).optional(),
  acknowledgeDuplicateReviewId: z.string().uuid().optional().nullable(),
});

export const updateHistoricalPlayerSchema = z.object({
  historicalPlayerId: z.string().uuid(),
  displayName: z.string().trim().min(1).max(80).optional(),
  shortBio: z.string().trim().max(500).optional().nullable(),
  primaryGameKey: z.string().trim().min(2).max(24).optional().nullable(),
  knownAs: z.array(z.string().trim().min(1).max(80)).max(12).optional(),
  curatorNotes: z.string().trim().max(2000).optional().nullable(),
});

export const setHistoricalStatusSchema = z.object({
  historicalPlayerId: z.string().uuid(),
  status: z.enum(HISTORICAL_PLAYER_STATUSES),
});

export const upsertPermissionSchema = z.object({
  subjectId: z.string().uuid(),
  scope: z.enum(LIKENESS_SCOPES),
  permittedChannels: z.array(z.enum(PERMITTED_CHANNELS)).default([]),
  expiresAt: z.string().datetime().optional().nullable(),
  permissionId: z.string().uuid().optional().nullable(),
});

export const setPermissionStatusSchema = z.object({
  permissionId: z.string().uuid(),
  status: z.enum(LIKENESS_PERMISSION_STATUSES),
  decisionNotes: z.string().trim().max(2000).optional().nullable(),
});

export const resolveDuplicateSchema = z.object({
  reviewId: z.string().uuid(),
  status: z.enum(["acknowledged_distinct", "dismissed", "blocked"]),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const ensureCommunitySubjectSchema = z.object({
  userId: z.string().uuid(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .min(3)
    .max(64)
    .optional()
    .nullable(),
});

export const bindSubjectCardSchema = z.object({
  subjectId: z.string().uuid(),
  tcgCardId: z.string().uuid(),
});

export type CreateHistoricalPlayerInput = z.infer<
  typeof createHistoricalPlayerSchema
>;
