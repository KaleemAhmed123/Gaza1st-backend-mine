import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { asyncHandler, sendSuccess } from "../../shared/http";
import { searchUniversities } from "./university.service";
import { universitySearchQuerySchema } from "./university.validation";

export const universityRouter = Router();

universityRouter.get(
  "/search",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { q: query, regionId, limit } = universitySearchQuerySchema.parse(req.query);

    const universities = await searchUniversities({ query, regionId, limit });
    sendSuccess(res, { universities });
  })
);
