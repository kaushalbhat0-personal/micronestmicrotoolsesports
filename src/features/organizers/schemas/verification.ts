import { z } from "zod";
import { VERIFICATION_DECISIONS } from "../domain/verification";

export const organizerIdSchema = z.string().uuid();

export const requestOrganizerVerificationSchema = z.object({
  organizerId: organizerIdSchema,
});

export const decideOrganizerVerificationSchema = z.object({
  caseId: organizerIdSchema,
  decision: z.enum(VERIFICATION_DECISIONS),
  reason: z.string().trim().max(500).optional(),
  discordEvidenceRef: z.string().trim().max(500).optional(),
});
