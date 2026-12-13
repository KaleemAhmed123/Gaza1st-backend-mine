import { prisma } from "../src/db/prisma";
import { convertQuillHtml } from "../src/shared/quill-to-tiptap";
import { sanitizeRichText } from "../src/shared/rich-text";

// One-off: converts saved Quill HTML to the Tiptap-compatible shape.
// Dry run by default; pass --apply to write. Run before the frontend deploy.

const apply = process.argv.includes("--apply");
const STORY_COLLECTION = "StudentStory";

interface Stats {
  scanned: number;
  changed: number;
  imagesRemoved: number;
  imageRowIds: string[];
  samples: Array<{ id: string; before: string; after: string }>;
}

const newStats = (): Stats => ({ scanned: 0, changed: 0, imagesRemoved: 0, imageRowIds: [], samples: [] });

const hasImg = (html: string) => /<img\b/i.test(html);
const convert = (html: string, allowImages: boolean) =>
  sanitizeRichText(convertQuillHtml(html), { allowImages });

// Converts one value; records stats for the row. Returns the new value (same as old when unchanged).
function convertValue(stats: Stats, rowId: string, old: string, allowImages: boolean, rowState: { changed: boolean; lostImage: boolean }): string {
  const next = convert(old, allowImages);
  if (next !== old) {
    rowState.changed = true;
    if (hasImg(old) && !hasImg(next)) rowState.lostImage = true;
    if (!apply && stats.samples.length < 3 && !stats.samples.some((s) => s.id === rowId)) {
      stats.samples.push({ id: rowId, before: old.slice(0, 200), after: next.slice(0, 200) });
    }
  }
  return next;
}

function finishRow(stats: Stats, rowId: string, rowState: { changed: boolean; lostImage: boolean }) {
  stats.scanned += 1;
  if (rowState.changed) stats.changed += 1;
  if (rowState.lostImage) {
    stats.imagesRemoved += 1;
    stats.imageRowIds.push(rowId);
  }
}

function report(name: string, stats: Stats) {
  console.log(`${name}: scanned ${stats.scanned}, changed ${stats.changed}, images removed: ${stats.imagesRemoved}`);
  if (stats.imagesRemoved > 0) {
    const verb = apply ? "were removed from" : "would be removed from";
    console.log(`WARNING: ${name}: images ${verb} rows: ${stats.imageRowIds.join(", ")}`);
  }
  if (!apply) {
    for (const s of stats.samples) {
      console.log(`  ${s.id}\n    before: ${s.before}\n    after:  ${s.after}`);
    }
  }
}

type Json = unknown;

// Converts each blocks[i].html string in a SitePage document. Returns [newDoc, changed, lostImage].
function convertPageDoc(stats: Stats, rowId: string, doc: Json, state: { changed: boolean; lostImage: boolean }): Json {
  if (!doc || typeof doc !== "object" || !Array.isArray((doc as { blocks?: unknown }).blocks)) return doc;
  const d = doc as { blocks: unknown[] };
  return {
    ...d,
    blocks: d.blocks.map((block) => {
      if (block && typeof block === "object" && typeof (block as { html?: unknown }).html === "string") {
        const b = block as { html: string };
        return { ...b, html: convertValue(stats, rowId, b.html, false, state) };
      }
      return block;
    })
  };
}

async function convertAnnouncements() {
  const stats = newStats();
  const rows = await prisma.announcement.findMany({ where: { OR: [{ deletedAt: null }, { deletedAt: { isSet: false } }] }, select: { id: true, body: true } });
  for (const row of rows) {
    const state = { changed: false, lostImage: false };
    const next = convertValue(stats, row.id, row.body, false, state);
    if (state.changed && apply) await prisma.announcement.update({ where: { id: row.id }, data: { body: next } });
    finishRow(stats, row.id, state);
  }
  report("announcement", stats);
}

async function convertFaqs() {
  const stats = newStats();
  const row = await prisma.appConfig.findUnique({ where: { key: "homepage_faqs" } });
  if (row && Array.isArray(row.value)) {
    const state = { changed: false, lostImage: false };
    const next = (row.value as unknown[]).map((item) => {
      if (item && typeof item === "object" && typeof (item as { a?: unknown }).a === "string") {
        const i = item as { a: string };
        return { ...i, a: convertValue(stats, row.id, i.a, false, state) };
      }
      return item;
    });
    if (state.changed && apply) {
      await prisma.appConfig.update({ where: { id: row.id }, data: { value: next as never } });
    }
    finishRow(stats, row.id, state);
  }
  report("appConfig homepage_faqs", stats);
}

async function convertAbout() {
  const stats = newStats();
  const row = await prisma.sitePage.findUnique({ where: { slug: "about" } });
  if (row) {
    const state = { changed: false, lostImage: false };
    const draft = convertPageDoc(stats, row.id, row.draft, state);
    const published = row.published == null ? row.published : convertPageDoc(stats, row.id, row.published, state);
    if (state.changed && apply) {
      await prisma.sitePage.update({
        where: { id: row.id },
        data: { draft: draft as never, ...(row.published == null ? {} : { published: published as never }) }
      });
    }
    finishRow(stats, row.id, state);
  }
  report("sitePage about", stats);
}

async function convertStories() {
  const stats = newStats();
  const rows = await prisma.studentStory.findMany({ select: { id: true, journey: true } });
  for (const row of rows) {
    const state = { changed: false, lostImage: false };
    const next = convertValue(stats, row.id, row.journey, true, state);
    if (state.changed && apply) await prisma.studentStory.update({ where: { id: row.id }, data: { journey: next } });
    finishRow(stats, row.id, state);
  }
  report("studentStory", stats);
}

async function backfillBodyMediaIds() {
  if (!apply) {
    console.log(`${STORY_COLLECTION}.bodyMediaIds backfill: skipped (dry run)`);
    return;
  }
  const result = await prisma.$runCommandRaw({
    update: STORY_COLLECTION,
    updates: [{ q: { bodyMediaIds: { $exists: false } }, u: { $set: { bodyMediaIds: [] } }, multi: true }]
  });
  const r = result as { n?: number; nModified?: number; ok?: number };
  console.log(`${STORY_COLLECTION}.bodyMediaIds backfill: matched ${r.n ?? "?"}, modified ${r.nModified ?? "?"}, ok ${r.ok ?? "?"}`);
}

async function main() {
  console.log(apply ? "Mode: APPLY" : "Mode: DRY RUN (pass --apply to write)");
  await convertAnnouncements();
  await convertFaqs();
  await convertAbout();
  await convertStories();
  await backfillBodyMediaIds();
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : "Unknown error");
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
