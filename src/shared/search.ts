// Prisma's MongoDB connector sends `contains` / `startsWith` / `endsWith`, and `equals` with
// `mode: "insensitive"`, to the server as a regex without escaping it, so user-typed text such as
// "Roma Tre (Uni" fails with an invalid-regex error (P2010, a 500) and "A.b" matches "Axb". Pass every
// user-supplied value through this before using it in those filters.
export function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
