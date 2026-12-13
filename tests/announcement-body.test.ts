import { describe, expect, it } from "vitest";
import { createAnnouncementSchema, updateAnnouncementSchema } from "../src/modules/announcements/announcement.validation";

describe("announcement body", () => {
  it("cleans the body on create and update", () => {
    const out = createAnnouncementSchema.parse({ title: "Title", body: '<p>Hi</p><img src=x onerror="alert(1)">' });
    expect(out.body).toBe("<p>Hi</p>");
    expect(updateAnnouncementSchema.parse({ body: "<p>Ok</p><script>x</script>" }).body).toBe("<p>Ok</p>");
  });
  it("rejects a body that is empty after cleaning", () => {
    expect(() => createAnnouncementSchema.parse({ title: "Title", body: "<script>alert(1)</script>" })).toThrow(/empty after removing/);
  });
});
