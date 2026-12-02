// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { PostMeta } from "@/lib/posts";
import type { SeriesNavigation } from "@/lib/post-relations";
import { postOgKicker, titleFontSize } from "@/lib/og";

const post: PostMeta = {
  slug: "p",
  title: "P",
  description: "d",
  date: "2026-01-01",
  tags: ["rag", "agents"],
  readingTime: 1,
  wordCount: 100,
};

describe("titleFontSize", () => {
  it.each([
    [1, 68],
    [50, 68],
    [51, 60],
    [80, 60],
    [81, 52],
  ])("steps down at 50 and 80 characters (%i chars -> %i)", (length, size) => {
    expect(titleFontSize("x".repeat(length))).toBe(size);
  });
});

describe("postOgKicker", () => {
  it("prefers series part, then first tag, then a default", () => {
    const series: SeriesNavigation = {
      name: "Production RAG",
      parts: [post, post],
      index: 1,
      prev: post,
      next: null,
    };
    expect(postOgKicker(post, series)).toBe("PRODUCTION RAG · PART 2");
    expect(postOgKicker(post, null)).toBe("RAG");
    expect(postOgKicker({ ...post, tags: [] }, null)).toBe("ARTICLE");
  });
});
