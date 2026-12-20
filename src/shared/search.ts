// Prisma's MongoDB connector sends `contains` / `startsWith` / `endsWith` to the server as a regex
// without escaping it, so user-typed text such as "Roma Tre (Uni" fails with an invalid-regex error
// and "A.b" matches "Axb". Pass every user search term through this before using it in those filters.
export function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
