import { describe, expect, it } from "vitest";
import { emailTemplates } from "../src/shared/email-templates";

describe("email greeting", () => {
  it("greets one person by name", () => {
    expect(emailTemplates.notification("Amal Haddad", "Query Updated", "Update")).toContain("<p>Hello Amal Haddad,</p>");
  });

  it("says just Hello when the email goes to a group", () => {
    const html = emailTemplates.notification(null, "New Query Raised", "Update");
    expect(html).toContain("<p>Hello,</p>");
    expect(html).not.toMatch(/Hello (Admin|Regional Admin|Mentor|Student|null|undefined)/);
  });

  it("uses the neutral greeting in the new volunteer email to admins", () => {
    const html = emailTemplates.adminNewVolunteer("Yousef Saleh", "yousef@example.org");
    expect(html).toContain("<p>Hello,</p>");
    expect(html).not.toContain("Hello Admin");
  });
});
