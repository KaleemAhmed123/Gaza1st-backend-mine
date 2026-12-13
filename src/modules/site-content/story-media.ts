import { parse } from "node-html-parser";
import { PUBLIC_MEDIA_SRC } from "../../shared/rich-text";

/** Unique media ids referenced by `<img src="/api/public/media/:id">` in story HTML, first-seen order. */
export function extractStoryMediaIds(html: string): string[] {
  const ids: string[] = [];
  for (const img of parse(html).querySelectorAll("img")) {
    const match = PUBLIC_MEDIA_SRC.exec(img.getAttribute("src") ?? "");
    if (match && !ids.includes(match[1])) ids.push(match[1]);
  }
  return ids;
}
