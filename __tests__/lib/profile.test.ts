// @vitest-environment node
import { describe, expect, it } from "vitest";
import { profile } from "@/lib/profile";

const allText = JSON.stringify(profile);

describe("profile wording", () => {
  it("does not narrow Apple Intelligence work to photos", () => {
    expect(allText).not.toMatch(/photos ranking|context in photos/i);
    expect(profile.summary).toContain("personal context in ranking and retrieval.");
    expect(profile.experience[0].highlights[0]).toMatch(
      /to enhance ranking and retrieval$/,
    );
  });

  it("states the agentic workflows focus and nothing more specific", () => {
    expect(profile.summary).toMatch(/agentic workflows/i);
    expect(profile.knowsAbout).toContain("Agentic workflows");
    const now = profile.now.sections.flatMap((s) => s.items).join(" ");
    expect(now).toMatch(/agentic workflows/i);
  });
});
