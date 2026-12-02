// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getAllPosts, getAllPostSlugs } from "@/lib/posts";
import {
  TOPIC_HUBS,
  getTagSummaries,
  isIndexableTag,
  tagHref,
} from "@/lib/topics";

import { makePost } from "../fixtures/post";

const post = (slug: string, tags: string[]) => makePost({ slug, tags });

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

describe("agentic-workflows hub", () => {
  const hub = TOPIC_HUBS.find((h) => h.tag === "agentic-workflows");

  it("is an indexable hub listing the six series parts in order", async () => {
    expect(hub?.startHere).toEqual([
      "anatomy-of-an-agentic-workflow",
      "context-engineering-for-long-running-agents",
      "orchestrating-multi-agent-workflows",
      "evaluating-agent-trajectories",
      "guardrails-and-safe-autonomy-for-agents",
      "shipping-agentic-workflows-to-production",
    ]);
    expect(isIndexableTag("agentic-workflows", 1)).toBe(true);
  });
});

describe("real content", () => {
  it("has 12 posts and a contiguous 1-6 Agentic Workflows series", async () => {
    const posts = await getAllPosts();
    expect(posts).toHaveLength(12);
    const orders = posts
      .filter((p) => p.series === "Agentic Workflows in Practice")
      .map((p) => p.seriesOrder)
      .sort();
    expect(orders).toEqual([1, 2, 3, 4, 5, 6]);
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
