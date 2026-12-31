import { beforeEach, describe, expect, it, vi } from "vitest";

const LOGO_A = "6b1d6f8cfc505d655e67e06e";
const LOGO_B = "6b0c169f955e881d17fac475";

const db = vi.hoisted(() => ({
  config: null as unknown,
  assets: [] as Array<{ id: string; alt: string; width: number; height: number }>
}));

vi.mock("../src/db/prisma", () => ({
  prisma: {
    appConfig: {
      findUnique: async () => (db.config === null ? null : { value: db.config }),
      upsert: async (args: { update: { value: unknown } }) => {
        db.config = args.update.value;
      }
    },
    mediaAsset: {
      findMany: async (args: { where: { id: { in: string[] }; isPublic: boolean; deletedAt: null } }) =>
        db.assets.filter((asset) => args.where.id.in.includes(asset.id))
    }
  }
}));
vi.mock("../src/shared/audit", () => ({ recordAuditLog: async () => undefined }));

import { getPartners, savePartners } from "../src/modules/site-content/partners.service";

const actor = { actorUserId: "u1" };
const asset = (id: string) => ({ id, alt: `Logo ${id}`, width: 300, height: 100 });

beforeEach(() => {
  db.config = null;
  db.assets = [asset(LOGO_A), asset(LOGO_B)];
});

describe("partners section", () => {
  it("starts with a default heading and no partners", async () => {
    expect(await getPartners()).toMatchObject({ heading: "Our partners", partners: [] });
  });

  it("saves the text and logos in order, and treats a blank name or link as not set", async () => {
    await savePartners(
      {
        heading: " Who we work with ",
        subheading: "",
        partners: [
          { mediaId: LOGO_B, name: "  ", url: "" },
          { mediaId: LOGO_A, name: " Example Trust ", url: "https://example.org" }
        ]
      },
      actor
    );

    const section = await getPartners();
    expect(section).toMatchObject({ heading: "Who we work with", subheading: "" });
    expect(section.partners.map((p) => [p.logo.id, p.name, p.url])).toEqual([
      [LOGO_B, null, null],
      [LOGO_A, "Example Trust", "https://example.org"]
    ]);
    expect(section.partners[0].logo.url).toBe(`/api/public/media/${LOGO_B}`);
  });

  it("rejects an empty heading, a non-web link and a logo that does not exist", async () => {
    const save = (input: unknown) => savePartners(input, actor);
    await expect(save({ heading: " ", partners: [] })).rejects.toThrow();
    await expect(
      save({ heading: "H", partners: [{ mediaId: LOGO_A, url: "javascript:alert(1)" }] })
    ).rejects.toThrow();
    db.assets = [asset(LOGO_A)];
    await expect(save({ heading: "H", partners: [{ mediaId: LOGO_B }] })).rejects.toMatchObject({ statusCode: 400 });
    expect(db.config).toBeNull();
  });

  it("leaves out a partner whose logo was deleted later", async () => {
    await savePartners({ heading: "H", partners: [{ mediaId: LOGO_A }, { mediaId: LOGO_B }] }, actor);
    db.assets = [asset(LOGO_B)];
    expect((await getPartners()).partners.map((p) => p.logo.id)).toEqual([LOGO_B]);
  });

  it("falls back to the default when the stored value is unusable", async () => {
    db.config = "not a section";
    expect(await getPartners()).toMatchObject({ heading: "Our partners", partners: [] });
  });
});
