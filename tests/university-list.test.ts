import { describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  rows: Array.from({ length: 180 }, (_, i) => ({ id: `u${i}`, name: `University ${String(i).padStart(3, "0")}` }))
}));

// Applies `take` the way Prisma does, so a limit in the query shortens the result.
vi.mock("../src/db/prisma", () => ({
  prisma: {
    university: {
      findMany: async (args: { take?: number }) => db.rows.slice(0, args.take ?? db.rows.length)
    }
  }
}));

import { listUniversities } from "../src/modules/config/config.service";

describe("listUniversities", () => {
  // Dropdowns load this list once and search inside it, so a missing row can never be found there.
  it("returns every active university, not just the first page", async () => {
    const universities = await listUniversities({});
    expect(universities).toHaveLength(180);
    expect(universities.at(-1)).toMatchObject({ name: "University 179" });
  });
});
