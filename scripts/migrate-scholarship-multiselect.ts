/**
 * One-off migration: Announcement.degreeLevel / Announcement.subject (single string)
 * -> Announcement.degreeLevels / Announcement.subjects (string arrays).
 *
 * Run once per environment BEFORE deploying the backend that reads the array fields:
 *   pnpm tsx scripts/migrate-scholarship-multiselect.ts
 *
 * Idempotent: only touches documents that still carry the legacy fields.
 * Uses raw Mongo commands because the Prisma client no longer knows the legacy fields.
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const LEGACY_TO_ARRAY_FIELD = [
  { legacy: "degreeLevel", next: "degreeLevels" },
  { legacy: "subject", next: "subjects" }
] as const;

async function migrateField(legacy: string, next: string) {
  // Copy a non-empty legacy string into a one-element array (aggregation-pipeline update).
  const copied = (await prisma.$runCommandRaw({
    update: "Announcement",
    updates: [
      {
        q: { [legacy]: { $type: "string", $ne: "" } },
        u: [{ $set: { [next]: [`$${legacy}`] } }],
        multi: true
      }
    ]
  })) as { nModified?: number };

  // Drop the legacy field everywhere (including null / empty-string leftovers).
  const removed = (await prisma.$runCommandRaw({
    update: "Announcement",
    updates: [{ q: { [legacy]: { $exists: true } }, u: { $unset: { [legacy]: "" } }, multi: true }]
  })) as { nModified?: number };

  // Rows that never had a value get an empty array so the field shape is uniform.
  const defaulted = (await prisma.$runCommandRaw({
    update: "Announcement",
    updates: [{ q: { [next]: { $exists: false } }, u: { $set: { [next]: [] } }, multi: true }]
  })) as { nModified?: number };

  console.log(
    `${legacy} -> ${next}: copied ${copied.nModified ?? 0}, legacy removed ${removed.nModified ?? 0}, defaulted ${defaulted.nModified ?? 0}`
  );
}

async function main() {
  for (const { legacy, next } of LEGACY_TO_ARRAY_FIELD) {
    await migrateField(legacy, next);
  }
}

main()
  .catch((error) => {
    console.error("Migration failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
