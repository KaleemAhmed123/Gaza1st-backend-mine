import { Request, Response } from "express";
import * as appConfigService from "./app-config.service";
import { invalidateModuleAccessCache } from "../../middleware/module-access.middleware";
import { homepageFaqsSchema } from "./homepage-faqs";

// Public configs allowed to be fetched without auth.
// community_guidelines_url / data_privacy_url used to live here but are now served as
// actual stored documents via /api/documents/legal/:key/preview — Document.status is the
// single source of truth for "the current one," not this config table.
const PUBLIC_CONFIG_KEYS = [
  "homepage_faqs",
  "announcement_limits",
  "enable_student_chat",
  "homepage_timeline",
  "navigation_tab_controls",
  "enable_public_stories"
];

export async function getPublicConfigHandler(req: Request, res: Response) {
  try {
    const { key } = req.params;
    if (!PUBLIC_CONFIG_KEYS.includes(key)) {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }
    const data = await appConfigService.getAppConfig(key);
    res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

export async function listConfigsHandler(req: Request, res: Response) {
  try {
    const data = await appConfigService.listAppConfigs();
    res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

export async function getConfigHandler(req: Request, res: Response) {
  try {
    const { key } = req.params;
    const data = await appConfigService.getAppConfig(key);
    res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

export async function updateConfigHandler(req: Request, res: Response) {
  try {
    const { key } = req.params;
    const { value } = req.body;
    const updatedBy = req.authUser?.id;
    
    if (value === undefined) {
      return res.status(400).json({ success: false, message: "Value is required" });
    }

    let stored = value;
    if (key === "homepage_faqs") {
      const parsed = homepageFaqsSchema.safeParse(value);
      if (!parsed.success) {
        return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message ?? "Invalid FAQ list" });
      }
      stored = parsed.data;
    }

    const data = await appConfigService.upsertAppConfig(key, stored, updatedBy);
    if (key === "navigation_tab_controls") {
      invalidateModuleAccessCache();
    }
    res.json({ success: true, data });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}
