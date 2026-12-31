import { prisma } from "../../db/prisma";
import { ApiError } from "../../shared/http";
import { recordAuditLog } from "../../shared/audit";
import { getAppConfig, upsertAppConfig } from "../config/app-config.service";
import { toMediaDto } from "./media.service";
import { partnersSectionSchema, type PartnersSection } from "./partners.validation";
import type { Actor } from "./request-actor";

// The whole section is one AppConfig value, so the text, the logos and their order save together.
const CONFIG_KEY = "homepage_partners";

const DEFAULT_SECTION: PartnersSection = {
  heading: "Our partners",
  subheading: "The organisations working with us to help students from Gaza reach university.",
  partners: []
};

async function loadSection(): Promise<PartnersSection> {
  const parsed = partnersSectionSchema.safeParse(await getAppConfig(CONFIG_KEY));
  return parsed.success ? parsed.data : DEFAULT_SECTION;
}

async function findLogos(section: PartnersSection) {
  const ids = [...new Set(section.partners.map((partner) => partner.mediaId))];
  if (!ids.length) return new Map<string, ReturnType<typeof toMediaDto>>();
  const assets = await prisma.mediaAsset.findMany({ where: { id: { in: ids }, isPublic: true, deletedAt: null } });
  return new Map(assets.map((asset) => [asset.id, toMediaDto(asset)]));
}

/** The section with each logo resolved. A partner whose logo no longer exists is left out. */
async function resolveSection(section: PartnersSection) {
  const logos = await findLogos(section);
  return {
    heading: section.heading,
    subheading: section.subheading,
    partners: section.partners.flatMap(({ mediaId, name, url }) => {
      const logo = logos.get(mediaId);
      return logo ? [{ logo, name, url }] : [];
    })
  };
}

/** Nothing here is a draft, so the admin screen and the website read the same data. */
export async function getPartners() {
  return resolveSection(await loadSection());
}

export async function savePartners(input: unknown, actor: Actor) {
  const section = partnersSectionSchema.parse(input);
  const logos = await findLogos(section);
  if (section.partners.some((partner) => !logos.has(partner.mediaId))) {
    throw new ApiError(400, "One or more logos no longer exist", "MEDIA_NOT_FOUND");
  }

  await upsertAppConfig(CONFIG_KEY, section, actor.actorUserId);
  await recordAuditLog({
    ...actor,
    action: "partners_section_updated",
    entityType: "app_config",
    metadata: { key: CONFIG_KEY, partners: section.partners.length }
  });
  return getPartners();
}
