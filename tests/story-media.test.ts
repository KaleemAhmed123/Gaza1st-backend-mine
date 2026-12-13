import { describe, expect, it } from "vitest";
import { extractStoryMediaIds } from "../src/modules/site-content/story-media";

const A = "6b1d6f8cfc505d655e67e06e";
const B = "6b0c169f955e881d17fac475";

describe("extractStoryMediaIds", () => {
  it("returns unique media ids in order", () => {
    const html = `<figure data-media-id="${A}"><img src="/api/public/media/${A}"></figure><p>x</p>` +
      `<figure data-media-id="${B}"><img src="/api/public/media/${B}" alt=""></figure><figure><img src="/api/public/media/${A}"></figure>`;
    expect(extractStoryMediaIds(html)).toEqual([A, B]);
  });
  it("ignores anything that is not our media URL", () => {
    expect(extractStoryMediaIds(`<img src="https://x.test/api/public/media/${A}"><p>/api/public/media/${B}</p>`)).toEqual([]);
    expect(extractStoryMediaIds("")).toEqual([]);
  });
});
