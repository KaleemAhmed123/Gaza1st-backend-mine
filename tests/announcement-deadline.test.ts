import { describe, expect, it } from "vitest";
import { createAnnouncementSchema, updateAnnouncementSchema } from "../src/modules/announcements/announcement.validation";

const base = { title: "Scholarship", body: "<p>Details</p>", category: "scholarships" };

describe("announcement deadline", () => {
  it("rejects the year 82027 that crashed the database save", () => {
    // The exact value from the production error: a typo in the year field of the date picker.
    expect(() => createAnnouncementSchema.parse({ ...base, deadline: "+082027-12-01T19:00:00.000Z" })).toThrow(/between the years 2000 and 2100/);
    expect(() => updateAnnouncementSchema.parse({ deadline: "+082027-12-01T19:00:00.000Z" })).toThrow(/between the years 2000 and 2100/);
  });

  it("rejects text that is not a date", () => {
    expect(() => createAnnouncementSchema.parse({ ...base, deadline: "not-a-date" })).toThrow(/between the years 2000 and 2100/);
  });

  it("keeps a real deadline as a date and allows no deadline", () => {
    expect(createAnnouncementSchema.parse({ ...base, deadline: "2027-02-17T00:00:00.000Z" }).deadline).toEqual(new Date("2027-02-17T00:00:00.000Z"));
    expect(createAnnouncementSchema.parse({ ...base, deadline: null }).deadline).toBeNull();
    expect(updateAnnouncementSchema.parse({}).deadline).toBeUndefined();
  });
});
