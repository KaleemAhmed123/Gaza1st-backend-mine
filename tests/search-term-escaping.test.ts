import { beforeEach, describe, expect, it, vi } from "vitest";

const ADMIN = "a".repeat(24);
const STUDENT = "b".repeat(24);

// Bracket and dot together: unescaped, "(" breaks the regex (P2010, a 500) and "." matches any character.
const TERM = "(A.b";
const LOOKALIKE = "(Axb";

const state = vi.hoisted(() => ({ calls: [] as unknown[], region: null as { id: string; name: string } | null }));

// Records the arguments of every Prisma call and answers with empty results, a master admin for user
// lookups and an approved profile for the student, so each service runs as far as its filtered query.
vi.mock("../src/db/prisma", () => {
  const answer = (model: string, method: string) => {
    if (method === "findMany" || method === "groupBy") return [];
    if (method === "count") return 0;
    if (model === "user") return { id: "a".repeat(24), roles: ["master_admin"], accountStatus: "active", deletedAt: null };
    if (model === "studentProfile") return { userId: "b".repeat(24), deletedAt: null, profileStatus: "approved" };
    if (model === "region") return state.region;
    return null;
  };
  const model = (name: string) =>
    new Proxy({}, {
      get: (_target, method: string) => async (args: unknown) => {
        state.calls.push(args);
        return answer(name, method);
      }
    });
  const prisma: Record<string, unknown> = new Proxy({}, {
    get: (_target, name: string) =>
      name === "$transaction"
        ? async (ops: unknown) => (Array.isArray(ops) ? Promise.all(ops) : (ops as (tx: unknown) => unknown)(prisma))
        : model(name)
  });
  return { prisma };
});

vi.mock("../src/shared/auth-scope", () => ({ getAdminScope: async () => ({ role: "master_admin" }) }));
vi.mock("../src/modules/config/app-config.service", () => ({ getAppConfig: async () => true }));

import { escapeRegex } from "../src/shared/search";
import { listAdminStudents } from "../src/modules/admin/students/admin-student-grid.service";
import { listAdminVolunteers } from "../src/modules/admin/volunteers/admin-volunteer-grid.service";
import { importCsvRows } from "../src/modules/admin/csv-imports/csv-import.service";
import { listPublicAnnouncements } from "../src/modules/announcements/announcement.service";
import { searchChatUsers } from "../src/modules/chat/chat.service";
import { listAllUniversities, listUniversities } from "../src/modules/config/config.service";
import { buildStudentWhere } from "../src/modules/csv-generator/csv-query-builder";
import { createMyOffer, listAdminOffers } from "../src/modules/offers/offer.service";
import { listAdminQueries, listMentorQueries } from "../src/modules/queries/query.service";

// How Prisma turns each string filter into a MongoDB regex. `equals` is a regex only when case-insensitive.
const MONGO_REGEX: Record<string, (pattern: string) => string> = {
  contains: (p) => p,
  startsWith: (p) => `^${p}`,
  endsWith: (p) => `${p}$`,
  equals: (p) => `^${p}$`
};

function regexFilters(value: unknown, found: Array<{ op: string; pattern: string }> = []) {
  if (Array.isArray(value)) {
    value.forEach((item) => regexFilters(item, found));
  } else if (value && typeof value === "object") {
    const filter = value as Record<string, unknown>;
    for (const op of ["contains", "startsWith", "endsWith"]) {
      if (typeof filter[op] === "string") found.push({ op, pattern: filter[op] as string });
    }
    if (typeof filter.equals === "string" && filter.mode === "insensitive") {
      found.push({ op: "equals", pattern: filter.equals });
    }
    Object.values(filter).forEach((item) => regexFilters(item, found));
  }
  return found;
}

// Every regex the database would get must be valid and match the typed text literally.
// `minimum` is how many such filters the function builds, so the test fails if a path is not reached
// (list functions reuse their filter for counts and summaries, so the total can be higher).
function expectLiteralFilters(args: unknown, minimum: number) {
  const filters = regexFilters(args);
  expect(filters.length).toBeGreaterThanOrEqual(minimum);
  for (const { op, pattern } of filters) {
    const regex = new RegExp(MONGO_REGEX[op](pattern), "i");
    expect(regex.test(TERM), `${op} ${pattern}`).toBe(true);
    expect(regex.test(LOOKALIKE), `${op} ${pattern}`).toBe(false);
  }
}

beforeEach(() => {
  state.calls = [];
  state.region = null;
});

describe("escapeRegex", () => {
  it("makes every regex character literal", () => {
    const text = ".*+?^${}()|[]\\/";
    expect(new RegExp(`^${escapeRegex(text)}$`).test(text)).toBe(true);
  });
});

describe("user-typed search text reaches MongoDB as plain text", () => {
  it("admin student grid search", async () => {
    await listAdminStudents(ADMIN, { page: 1, pageSize: 25, search: TERM } as never);
    expectLiteralFilters(state.calls, 4);
  });

  it("admin volunteer grid search", async () => {
    await listAdminVolunteers(ADMIN, { page: 1, pageSize: 25, search: TERM } as never);
    expectLiteralFilters(state.calls, 4);
  });

  it("public scholarship and announcement search", async () => {
    await listPublicAnnouncements({ page: 1, pageSize: 25, search: TERM } as never);
    expectLiteralFilters(state.calls, 4);
  });

  it("chat user search by name, email and university", async () => {
    await searchChatUsers(TERM, undefined, undefined, TERM);
    expectLiteralFilters(state.calls, 4);
  });

  it("university dropdown search", async () => {
    await listUniversities({ search: TERM } as never);
    await listAllUniversities({ search: TERM } as never);
    expectLiteralFilters(state.calls, 2);
  });

  it("student CSV export scholarship name filter", () => {
    const where = buildStudentWhere({ filters: { scholarshipName: TERM } } as never, { role: "master_admin" } as never);
    expectLiteralFilters(where, 1);
  });

  it("admin offer filters and search", async () => {
    await listAdminOffers(ADMIN, {
      page: 1,
      pageSize: 25,
      offerType: TERM,
      universityName: TERM,
      courseField: TERM,
      courseLevel: TERM,
      search: TERM
    } as never);
    expectLiteralFilters(state.calls, 9);
  });

  // A typed country with a bracket used to fail with a 500; now no region matches, so it is a 400.
  it("offer university country lookup", async () => {
    await expect(createMyOffer(STUDENT, { universityCountry: TERM } as never)).rejects.toMatchObject({ statusCode: 400 });
    expectLiteralFilters(state.calls, 1);
  });

  it("admin and mentor query filters", async () => {
    await listAdminQueries(ADMIN, { assignedToName: TERM, title: TERM } as never);
    await listMentorQueries(ADMIN, { title: TERM } as never);
    expectLiteralFilters(state.calls, 3);
  });

  // A "." in a CSV cell used to match other names, so a new university could be reported as a duplicate.
  it("CSV import region and duplicate-university lookups", async () => {
    state.region = { id: "c".repeat(24), name: "Italy" };
    await importCsvRows("universities", [[TERM, TERM, TERM]]);
    expectLiteralFilters(state.calls, 3);
  });
});
