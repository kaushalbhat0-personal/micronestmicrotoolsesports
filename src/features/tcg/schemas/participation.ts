import { z } from "zod";

export const setTcgParticipationInputSchema = z
  .object({
    participates: z.boolean(),
  })
  .strict();

export type SetTcgParticipationInput = z.infer<
  typeof setTcgParticipationInputSchema
>;
