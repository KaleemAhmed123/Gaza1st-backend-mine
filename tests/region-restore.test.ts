import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = { id: string; name: string; code: string; isActive?: boolean; deletedAt?: Date | null };

const db = vi.hoisted(() => ({ rows: [] as Row[] }));

// Mimics Prisma on MongoDB: `deletedAt: null` does not match a document that lacks the field, and
// name and code are unique across every document, including hidden ones.
vi.mock("../src/db/prisma", () => {
  const assertUnique = (data: Partial<Row>, id?: string) => {
    if (db.rows.some((r) => r.id !== id && (r.name === data.name || r.code === data.code))) throw new Error("P2002");
  };
  return {
    prisma: {
      region: {
        findMany: async (args?: { where?: { deletedAt?: null } }) =>
          db.rows.filter((r) => !args?.where || r.deletedAt === null),
        create: async ({ data }: { data: Omit<Row, "id"> }) => {
          assertUnique(data);
          const row = { id: `new-${db.rows.length}`, ...data };
          db.rows.push(row);
          return row;
        },
        update: async ({ where, data }: { where: { id: string }; data: Partial<Row> }) => {
          assertUnique(data, where.id);
          return Object.assign(db.rows.find((r) => r.id === where.id)!, data);
        }
      }
    }
  };
});

import { importCsvRows } from "../src/modules/admin/csv-imports/csv-import.service";
import { createRegion, listRegions } from "../src/modules/config/config.service";

const deleted = (id: string, name: string, code: string): Row => ({ id, name, code, isActive: false, deletedAt: new Date() });

beforeEach(() => {
  db.rows = [];
});

describe("createRegion", () => {
  it("creates a new region", async () => {
    await createRegion({ name: "Italy", code: "IT" });
    expect(db.rows).toMatchObject([{ name: "Italy", code: "IT", deletedAt: null }]);
  });

  it("brings back a deleted region, keeping its id so linked universities return", async () => {
    db.rows = [deleted("it", "italy", "ITA")];
    const region = await createRegion({ name: "Italy", code: "IT" });
    expect(region).toMatchObject({ id: "it", name: "Italy", code: "IT", isActive: true, deletedAt: null });
    expect(db.rows).toHaveLength(1);
  });

  it("brings back a region saved without deletedAt, which no list shows", async () => {
    db.rows = [{ id: "ie", name: "Ireland", code: "IE", isActive: true }];
    await expect(createRegion({ name: "Ireland", code: "IE" })).resolves.toMatchObject({ id: "ie", deletedAt: null });
  });

  it("rejects a region that is already listed", async () => {
    db.rows = [{ id: "it", name: "Italy", code: "IT", isActive: true, deletedAt: null }];
    await expect(createRegion({ name: "italy", code: "XX" })).rejects.toMatchObject({ statusCode: 409 });
  });

  it("never turns a different deleted country into the new one because the code matches", async () => {
    db.rows = [deleted("ir", "Iran", "IR")];
    await expect(createRegion({ name: "Ireland", code: "IR" })).rejects.toThrow(/Iran/);
    expect(db.rows[0]).toMatchObject({ name: "Iran", isActive: false });
  });
});

describe("region sheet upload", () => {
  it("adds regions that the public list can see", async () => {
    await importCsvRows("regions", [["Ireland", "IE"]]);
    expect(await listRegions()).toHaveLength(1);
  });

  it("brings back deleted regions and still reports listed ones as duplicates", async () => {
    db.rows = [deleted("it", "Italy", "IT"), { id: "uk", name: "UK", code: "GB", isActive: true, deletedAt: null }];
    const { results } = await importCsvRows("regions", [["Italy", "IT"], ["UK", "GB"]]);
    expect(results.map((r) => r.success)).toEqual([true, false]);
    expect(await listRegions()).toHaveLength(2);
  });
});
