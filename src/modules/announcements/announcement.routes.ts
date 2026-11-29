import { RoleCode } from "@prisma/client";
import { Router } from "express";
import { requireActiveBlogger, requireRole, requireAuth } from "../../middleware/auth.middleware";
import { requireModuleEnabled } from "../../middleware/module-access.middleware";
import { uploadSingleDocument } from "../documents/upload.middleware";
import {
  createAnnouncementHandler,
  deleteAnnouncementHandler,
  getAdminAnnouncementHandler,
  getPublishedAnnouncementHandler,
  listAdminAnnouncementsHandler,
  listPublishedAnnouncementsHandler,
  listPublicAnnouncementsHandler,
  getPublicAnnouncementHandler,
  downloadPublicAnnouncementGuideHandler,
  updateAnnouncementHandler,
  uploadAnnouncementGuideHandler,
  removeAnnouncementGuideHandler,
  downloadAnnouncementGuideHandler
} from "./announcement.controller";

export const announcementRouter = Router();
export const adminAnnouncementRouter = Router();
export const bloggerAnnouncementRouter = Router();

// Public endpoints (no authentication required)
announcementRouter.get("/public", listPublicAnnouncementsHandler);
announcementRouter.get("/public/:id/guide", downloadPublicAnnouncementGuideHandler);
announcementRouter.get("/public/:id", getPublicAnnouncementHandler);

// Internal published endpoints (authentication required)
announcementRouter.use(requireAuth, requireModuleEnabled("announcements"));
announcementRouter.get("/", listPublishedAnnouncementsHandler);
announcementRouter.get("/:id/guide", downloadAnnouncementGuideHandler);
announcementRouter.get("/:id", getPublishedAnnouncementHandler);

adminAnnouncementRouter.use(requireAuth, requireModuleEnabled("announcements"), requireRole([RoleCode.master_admin, RoleCode.regional_admin]));
mountAnnouncementManagementRoutes(adminAnnouncementRouter);

// Bloggers reuse the same handlers; the service limits them to their own public scholarships & processes.
bloggerAnnouncementRouter.use(requireAuth, requireActiveBlogger);
mountAnnouncementManagementRoutes(bloggerAnnouncementRouter);

function mountAnnouncementManagementRoutes(router: Router) {
  router.get("/", listAdminAnnouncementsHandler);
  router.post("/", createAnnouncementHandler);
  router.get("/:id", getAdminAnnouncementHandler);
  router.patch("/:id", updateAnnouncementHandler);
  router.post("/:id/guide", uploadSingleDocument, uploadAnnouncementGuideHandler);
  router.delete("/:id/guide", removeAnnouncementGuideHandler);
  router.delete("/:id", deleteAnnouncementHandler);
}
