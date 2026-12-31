import { z } from "zod";
import { objectIdSchema } from "../../shared/validation";

/** Optional text: a blank value means "not set", so the website shows nothing for it. */
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((v) => v || null);

export const partnersSectionSchema = z.object({
  heading: z.string().trim().min(1, "Heading is required").max(120),
  subheading: z.string().trim().max(400).default(""),
  partners: z
    .array(
      z.object({
        mediaId: objectIdSchema,
        name: optionalText(100),
        url: optionalText(500).refine((v) => v === null || /^https?:\/\/\S+$/i.test(v), "Use a full link starting with https://")
      })
    )
    .max(60)
    .default([])
});

export type PartnersSection = z.infer<typeof partnersSectionSchema>;
