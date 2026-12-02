import { describe, expect, it } from "vitest";
import { absoluteUrl } from "@/lib/site";

describe("absoluteUrl", () => {
  it("returns the bare origin for root", () => {
    expect(absoluteUrl("/")).toBe("https://manukothari.com");
    expect(absoluteUrl()).toBe("https://manukothari.com");
  });

  it("adds a missing leading slash", () => {
    expect(absoluteUrl("blog")).toBe("https://manukothari.com/blog");
  });

  it("percent-encodes spaces in tag paths", () => {
    expect(absoluteUrl("/blog/tags/vector search")).toBe(
      "https://manukothari.com/blog/tags/vector%20search",
    );
  });

  it("leaves absolute URLs unchanged", () => {
    expect(absoluteUrl("https://example.org/x")).toBe("https://example.org/x");
  });
});
