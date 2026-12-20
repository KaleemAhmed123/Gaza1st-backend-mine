import { describe, expect, it, vi } from "vitest";

type Row = { id: string; name: string; city: string | null };
type ContainsFilter = { contains: string; mode?: string };
type Where = { OR?: Array<{ name?: ContainsFilter; city?: ContainsFilter }> };

const db = vi.hoisted(() => ({
  rows: [
    { id: "1", name: "Roma Tre University (Uniroma3)", city: "Rome" },
    { id: "2", name: "Università degli Studi Roma Tre)", city: "Rome" },
    { id: "3", name: "Axb Institute", city: null }
  ] as Row[]
}));

// Mimics Prisma on MongoDB: `contains` is sent to the server as a regex without escaping, so an
// unbalanced bracket in the search term fails exactly as `$regexMatch` does in production.
vi.mock("../src/db/prisma", () => {
  const matches = (value: string | null, filter?: ContainsFilter) =>
    !!filter && value !== null && new RegExp(filter.contains, filter.mode === "insensitive" ? "i" : "").test(value);
  return {
    prisma: {
      university: {
        findMany: async ({ where }: { where: Where }) =>
          db.rows.filter((row) => !where.OR || where.OR.some((f) => matches(row.name, f.name) || matches(row.city, f.city)))
      }
    }
  };
});

import { searchUniversities } from "../src/modules/offers/university.service";
import { universitySearchQuerySchema } from "../src/modules/offers/university.validation";

describe("searchUniversities", () => {
  // A student typing "Roma Tre University (Uni" got a 500 because "(" opened an unclosed regex group.
  it("finds a university while the student is still typing an opening bracket", async () => {
    const universities = await searchUniversities({ query: "Roma Tre University (Uni" });
    expect(universities.map((u) => u.id)).toEqual(["1"]);
  });

  it("finds a university whose name has a closing bracket", async () => {
    const universities = await searchUniversities({ query: "Università degli Studi Roma Tre)" });
    expect(universities.map((u) => u.id)).toEqual(["2"]);
  });

  it("treats other regex characters as plain text", async () => {
    expect(await searchUniversities({ query: "A.b" })).toEqual([]);
    expect(await searchUniversities({ query: "[" })).toEqual([]);
  });
});

describe("universitySearchQuerySchema", () => {
  it("rejects a region id that is not an ObjectId instead of passing it to the database", () => {
    expect(() => universitySearchQuerySchema.parse({ q: "Roma", regionId: "ex-st" })).toThrow();
  });

  it("accepts a normal search and fills in defaults", () => {
    expect(universitySearchQuerySchema.parse({ q: "Roma", regionId: "a".repeat(24) })).toEqual({
      q: "Roma",
      regionId: "a".repeat(24),
      limit: 20
    });
  });
});
