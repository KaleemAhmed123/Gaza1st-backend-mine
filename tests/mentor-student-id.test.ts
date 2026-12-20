import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({ offerQueries: 0 }));

// Mimics Prisma on MongoDB: an id that is not a 24-character hex string fails with P2023.
vi.mock("../src/db/prisma", () => ({
  prisma: {
    user: { findFirst: async () => ({ id: "m".repeat(24) }) },
    offer: {
      findMany: async ({ where }: { where: { studentUserId: string } }) => {
        db.offerQueries += 1;
        if (!/^[a-f\d]{24}$/i.test(where.studentUserId)) throw new Error("P2023 Malformed ObjectID");
        return [];
      }
    }
  }
}));

import { errorHandler } from "../src/middleware/error.middleware";
import { getMentorStudentDetailsHandler } from "../src/modules/offers/mentor-student.controller";

// Runs the handler the way Express does, then shapes whatever it passed to `next` with the real
// error handler, so the test sees the status code the browser would get.
async function request(id: string) {
  const res = { statusCode: 200, body: undefined as unknown };
  const response = {
    status(code: number) {
      res.statusCode = code;
      return response;
    },
    json(body: unknown) {
      res.body = body;
      return response;
    }
  } as unknown as Response;
  const req = { params: { id }, authUser: { id: "m".repeat(24) } } as unknown as Request;
  const error = await new Promise<unknown>((resolve) => {
    getMentorStudentDetailsHandler(req, response, resolve as NextFunction);
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
  errorHandler(error as Error, req, response, () => {});
  return res;
}

describe("GET /api/mentor/students/:id", () => {
  // Production logged a 500 for /api/mentor/students/ex-st.
  it("answers 400 for an id that is not an ObjectId, without querying the database", async () => {
    db.offerQueries = 0;
    const res = await request("ex-st");
    expect(res.statusCode).toBe(400);
    expect(db.offerQueries).toBe(0);
  });

  it("still answers 403 for a well-formed id of a student the mentor is not assigned to", async () => {
    const res = await request("a".repeat(24));
    expect(res.statusCode).toBe(403);
  });
});
