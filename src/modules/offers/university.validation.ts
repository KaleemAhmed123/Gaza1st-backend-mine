import { z } from "zod";
import { objectIdSchema } from "../../shared/validation";

export const universitySearchQuerySchema = z.object({
  q: z.string().default(""),
  regionId: objectIdSchema.optional(),
  limit: z.coerce.number().int().positive().default(20)
});
