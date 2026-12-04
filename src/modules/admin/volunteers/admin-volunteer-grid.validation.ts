import { RoleCode, VolunteerStatus } from "@prisma/client";
import { z } from "zod";
import { objectIdSchema } from "../../../shared/validation";

export const listAdminVolunteersQuerySchema = z.object({
  search: z.string().min(1).optional(),
  volunteerStatus: z.nativeEnum(VolunteerStatus).optional(),
  role: z.nativeEnum(RoleCode).optional(),
  preferredRegionId: objectIdSchema.optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(25)
});

export const updateVolunteerAssignmentSchema = z.object({
  volunteerStatus: z.nativeEnum(VolunteerStatus).optional(),
  preferredRegionId: objectIdSchema.optional(),
  mentorEnabled: z.boolean().optional(),
  bloggerEnabled: z.boolean().optional(),
  notes: z.string().optional()
});

export type ListAdminVolunteersQuery = z.infer<typeof listAdminVolunteersQuerySchema>;
export type UpdateVolunteerAssignmentInput = z.infer<typeof updateVolunteerAssignmentSchema>;
