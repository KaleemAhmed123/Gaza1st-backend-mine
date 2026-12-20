import { z } from "zod";
import { objectIdSchema } from "../../shared/validation";
import { richTextBody } from "../../shared/rich-text";

export const listAnnouncementsQuerySchema = z.object({
  category: z.string().min(1).optional(),
  universityId: objectIdSchema.optional(),
  regionId: objectIdSchema.optional(),
  isPublic: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === "true"))
});

export const listPublicAnnouncementsQuerySchema = z.object({
  category: z.string().min(1).optional(),
  universityId: objectIdSchema.optional(),
  regionId: objectIdSchema.optional(),
  search: z.string().optional(),
  degreeLevel: z.string().optional(),
  fundingType: z.string().optional(),
  subject: z.string().optional(),
  scholarshipStatus: z.string().optional(),
  deadlineStatus: z.enum(["open", "closing_soon", "future", "rolling", "closed"]).optional()
});

export const listAdminAnnouncementsQuerySchema = z.object({
  category: z.string().min(1).optional(),
  universityId: objectIdSchema.optional(),
  regionId: objectIdSchema.optional(),
  isPublic: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === "true")),
  isPublished: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => (value === undefined ? undefined : value === "true"))
});

// A deadline must be a real date in a sensible range. The date picker accepts years up to 275760, so
// one extra digit (82027) reached the database, which cannot store it, and the save failed with a 500.
const deadlineSchema = z
  .string()
  .nullable()
  .optional()
  .transform((value) => (value ? new Date(value) : null))
  .refine((date) => date === null || (!Number.isNaN(date.getTime()) && date.getUTCFullYear() >= 2000 && date.getUTCFullYear() <= 2100), {
    message: "Deadline must be a real date between the years 2000 and 2100"
  });

export const createAnnouncementSchema = z.object({
  title: z.string().min(3).max(180),
  body: richTextBody(500_000),
  category: z.string().min(1).optional(),
  isPublished: z.boolean().optional(),
  isPublic: z.boolean().optional(),
  regionId: objectIdSchema.nullable().optional(),
  universityId: objectIdSchema.nullable().optional(),
  showApplyButton: z.boolean().optional(),
  applyLink: z.string().max(2000).nullable().optional(),

  // Scholarship specifications
  degreeLevels: z.array(z.string().min(1).max(100)).max(100).optional(),
  subjects: z.array(z.string().min(1).max(100)).max(200).optional(),
  fundingType: z.string().nullable().optional(),
  scholarshipStatus: z.string().nullable().optional(),
  deadline: deadlineSchema,
  isRollingDeadline: z.boolean().optional(),
  provider: z.string().max(200).nullable().optional(),
  officialUrl: z.string().max(2000).nullable().optional(),
  duration: z.string().max(100).nullable().optional(),
  scholarshipDetails: z.record(z.unknown()).nullable().optional()
});

export const updateAnnouncementSchema = createAnnouncementSchema.partial();

export type ListAnnouncementsQuery = z.infer<typeof listAnnouncementsQuerySchema>;
export type ListPublicAnnouncementsQuery = z.infer<typeof listPublicAnnouncementsQuerySchema>;
export type ListAdminAnnouncementsQuery = z.infer<typeof listAdminAnnouncementsQuerySchema>;
export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
