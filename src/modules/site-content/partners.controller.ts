import { asyncHandler, sendSuccess } from "../../shared/http";
import { actorFrom } from "./request-actor";
import { getPartners, savePartners } from "./partners.service";

export const getPublicPartnersHandler = asyncHandler(async (_req, res) => {
  const section = await getPartners();
  res.setHeader("Cache-Control", "public, max-age=60");
  sendSuccess(res, { section });
});

export const getAdminPartnersHandler = asyncHandler(async (_req, res) => {
  sendSuccess(res, { section: await getPartners() });
});

export const savePartnersHandler = asyncHandler(async (req, res) => {
  sendSuccess(res, { section: await savePartners(req.body, actorFrom(req)) });
});
