import { beforeEach, describe, expect, it, vi } from "vitest";

const UK = "a".repeat(24);
const ITALY = "b".repeat(24);
const POST = "c".repeat(24);

const db = vi.hoisted(() => ({
  post: {} as Record<string, unknown>,
  listWhere: undefined as { OR?: unknown[] } | undefined,
  created: undefined as Record<string, unknown> | undefined
}));

// The student in these tests has one offer, in the UK.
vi.mock("../src/db/prisma", () => ({
  prisma: {
    offer: { findMany: async () => [{ regionId: "a".repeat(24) }] },
    region: { findFirst: async ({ where }: { where: { id: string } }) => ({ id: where.id }) },
    regionalAdminProfile: { findUnique: async () => ({ regionId: "a".repeat(24) }) },
    appConfig: { findUnique: async () => null },
    user: { findMany: async () => [] },
    announcement: {
      findFirst: async () => db.post,
      findMany: async ({ where }: { where: { OR?: unknown[] } }) => {
        db.listWhere = where;
        return [];
      },
      create: async ({ data }: { data: Record<string, unknown> }) => {
        db.created = data;
        return { id: "c".repeat(24), ...data };
      }
    }
  }
}));
vi.mock("../src/shared/audit", () => ({ recordAuditLog: async () => undefined }));

import {
  createAnnouncement,
  getPublishedAnnouncement,
  listAdminAnnouncements,
  listPublishedAnnouncements
} from "../src/modules/announcements/announcement.service";

const student = { id: "s1", roles: ["student"] };
const scholarship = { title: "Law award", body: "<p>Text</p>", category: "scholarships", degreeLevels: ["masters"], subjects: ["law"] };

beforeEach(() => {
  db.listWhere = undefined;
  db.created = undefined;
});

describe("region of a public post", () => {
  it("does not hide the post from signed-in students of other regions", async () => {
    db.post = { id: POST, regionId: ITALY, isPublic: true };
    await expect(getPublishedAnnouncement(POST, student)).resolves.toMatchObject({ id: POST });

    await listPublishedAnnouncements({}, student);
    expect(db.listWhere?.OR).toContainEqual({ isPublic: true });
  });

  it("stays listed for regional admins of other regions", async () => {
    await listAdminAnnouncements({} as never, { id: "r1", roles: ["regional_admin"] });
    expect(db.listWhere?.OR).toContainEqual({ isPublic: true });
  });

  it("is kept when a mentor publishes, and the post is always public", async () => {
    await createAnnouncement({ user: { id: "m1", roles: ["mentor"] }, data: { ...scholarship, regionId: UK, isPublic: false } as never });
    expect(db.created).toMatchObject({ regionId: UK, isPublic: true });
  });
});

describe("region of a portal-only post", () => {
  it("still restricts who can open it", async () => {
    db.post = { id: POST, regionId: ITALY, isPublic: false };
    await expect(getPublishedAnnouncement(POST, student)).rejects.toMatchObject({ statusCode: 403 });
  });
});
