// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getAllPostSlugs, type PostMeta } from "@/lib/posts";
import {
  TOPIC_HUBS,
  getTagSummaries,
  isIndexableTag,
  tagHref,
} from "@/lib/topics";

function post(slug: string, tags: string[]): PostMeta {
  return {
    slug,
    title: slug,
    description: slug,
    date: "2026-01-01",
    tags,
    readingTime: 1,
    wordCount: 100,
  };
}

describe("tagHref", () => {
  it("encodes spaces and lowercases like existing links", () => {
    expect(tagHref("Google ADK")).toBe("/blog/tags/google%20adk");
    expect(tagHref("  RAG ")).toBe("/blog/tags/rag");
  });
});

describe("isIndexableTag", () => {
  it.each([
    ["rag", 1, true],
    ["evaluation", 1, true],
    ["lora", 1, false],
    ["lora", 2, true],
    ["Fine-Tuning", 1, false],
  ])("%s with %i post(s) -> %s", (tag, count, expected) => {
    expect(isIndexableTag(tag, count)).toBe(expected);
  });
});

describe("getTagSummaries", () => {
  it("counts case-insensitively and sorts by count then tag", () => {
    const summaries = getTagSummaries([
      post("a", ["RAG", "Gemini"]),
      post("b", ["rag", "Lora"]),
      post("c", ["Gemini", "Agents"]),
      post("d", ["rag"]),
    ]);
    expect(summaries.map((s) => [s.tag, s.count])).toEqual([
      ["rag", 3],
      ["gemini", 2],
      ["agents", 1],
      ["lora", 1],
    ]);
    expect(summaries[0].hub?.tag).toBe("rag");
    expect(summaries[3].hub).toBeUndefined();
  });
});

describe("TOPIC_HUBS", () => {
  it("every hub startHere slug exists in content", async () => {
    const slugs = new Set(await getAllPostSlugs());
    const missing = TOPIC_HUBS.flatMap((hub) =>
      hub.startHere
        .filter((slug) => !slugs.has(slug))
        .map((slug) => `${hub.tag}:${slug}`),
    );
    expect(missing).toEqual([]);
  });
});
