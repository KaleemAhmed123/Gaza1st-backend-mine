import { describe, expect, it } from "vitest";
import { homepageFaqsSchema } from "../src/modules/config/homepage-faqs";

describe("homepageFaqsSchema", () => {
  it("cleans each answer", () => {
    expect(homepageFaqsSchema.parse([{ q: " Q ", a: "<p>A</p><script>x</script>" }])).toEqual([{ q: "Q", a: "<p>A</p>" }]);
  });
  it("rejects an empty FAQ answer and non-arrays", () => {
    expect(() => homepageFaqsSchema.parse([{ q: "Q", a: "<p></p>" }])).toThrow();
    expect(() => homepageFaqsSchema.parse({ q: "Q", a: "A" })).toThrow();
  });
});
