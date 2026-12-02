import { describe, expect, it } from "vitest";
import type { PostMeta } from "@/lib/posts";
import {
  getAllSeries,
  getRelatedPosts,
  getSeriesNavigation,
  groupPostsByYear,
} from "@/lib/post-relations";

function post(slug: string, overrides: Partial<PostMeta> = {}): PostMeta {
  return {
    slug,
    title: slug,
    description: `${slug} description`,
    date: "2026-01-01",
    tags: [],
    readingTime: 1,
    wordCount: 100,
    ...overrides,
  };
}

describe("getRelatedPosts", () => {
  it("excludes the current post", () => {
    const current = post("a", { tags: ["rag"] });
    const result = getRelatedPosts(current, [current, post("b", { tags: ["rag"] })]);
    expect(result.map((p) => p.slug)).toEqual(["b"]);
  });

  it("ranks by shared tags then recency, ignoring tag case", () => {
    const current = post("cur", { tags: ["RAG", "Gemini"] });
    const all = [
      current,
      post("one-tag-new", { tags: ["rag"], date: "2026-03-01" }),
      post("two-tags-old", { tags: ["gemini", "RAG"], date: "2026-01-01" }),
      post("one-tag-old", { tags: ["gemini"], date: "2026-02-01" }),
    ];
    expect(getRelatedPosts(current, all).map((p) => p.slug)).toEqual([
      "two-tags-old",
      "one-tag-new",
      "one-tag-old",
    ]);
  });

  it("excludes same-series posts", () => {
    const current = post("p1", { tags: ["rag"], series: "S", seriesOrder: 1 });
    const all = [
      current,
      post("p2", { tags: ["rag"], series: "S", seriesOrder: 2 }),
      post("other", { tags: ["rag"] }),
    ];
    expect(getRelatedPosts(current, all).map((p) => p.slug)).toEqual(["other"]);
  });

  it("fills with recent posts when overlap is insufficient", () => {
    const current = post("cur", { tags: ["rag"] });
    const all = [
      current,
      post("match", { tags: ["rag"], date: "2026-01-01" }),
      post("newest", { tags: ["x"], date: "2026-05-01" }),
      post("newer", { tags: ["y"], date: "2026-04-01" }),
      post("oldest", { tags: ["z"], date: "2025-01-01" }),
    ];
    expect(getRelatedPosts(current, all).map((p) => p.slug)).toEqual([
      "match",
      "newest",
      "newer",
    ]);
  });

  it("never exceeds the limit", () => {
    const current = post("cur", { tags: ["rag"] });
    const all = [
      current,
      ...["a", "b", "c", "d", "e"].map((s) => post(s, { tags: ["rag"] })),
    ];
    expect(getRelatedPosts(current, all)).toHaveLength(3);
    expect(getRelatedPosts(current, all, 2)).toHaveLength(2);
  });
});

describe("getSeriesNavigation", () => {
  it("returns null without a series or with a single part", () => {
    const plain = post("plain");
    const lone = post("lone", { series: "Solo", seriesOrder: 1 });
    expect(getSeriesNavigation(plain, [plain, lone])).toBeNull();
    expect(getSeriesNavigation(lone, [plain, lone])).toBeNull();
  });

  it("orders parts by seriesOrder", () => {
    const p3 = post("p3", { series: "S", seriesOrder: 3, date: "2026-01-01" });
    const p1 = post("p1", { series: "S", seriesOrder: 1, date: "2026-03-01" });
    const p2 = post("p2", { series: "S", seriesOrder: 2, date: "2026-02-01" });
    const nav = getSeriesNavigation(p2, [p3, p1, p2]);
    expect(nav?.parts.map((p) => p.slug)).toEqual(["p1", "p2", "p3"]);
    expect(nav?.index).toBe(1);
    expect(nav?.name).toBe("S");
    expect(nav?.prev?.slug).toBe("p1");
    expect(nav?.next?.slug).toBe("p3");
  });

  it("sets null prev and next at the boundaries", () => {
    const p1 = post("p1", { series: "S", seriesOrder: 1 });
    const p2 = post("p2", { series: "S", seriesOrder: 2 });
    expect(getSeriesNavigation(p1, [p1, p2])?.prev).toBeNull();
    expect(getSeriesNavigation(p2, [p1, p2])?.next).toBeNull();
  });
});

describe("getAllSeries", () => {
  it("omits single-part series and lists the newest series first", () => {
    const all = [
      post("a1", { series: "Old", seriesOrder: 1, date: "2026-01-01" }),
      post("a2", { series: "Old", seriesOrder: 2, date: "2026-01-10" }),
      post("b1", { series: "New", seriesOrder: 1, date: "2026-03-01" }),
      post("b2", { series: "New", seriesOrder: 2, date: "2026-04-01" }),
      post("solo", { series: "Solo", seriesOrder: 1, date: "2026-05-01" }),
      post("plain"),
    ];
    const series = getAllSeries(all);
    expect(series.map((s) => s.name)).toEqual(["New", "Old"]);
    expect(series[0].parts.map((p) => p.slug)).toEqual(["b1", "b2"]);
  });
});

describe("groupPostsByYear", () => {
  it("groups and orders by year, preserving input order within a year", () => {
    const posts = [
      post("a", { date: "2025-12-31" }),
      post("b", { date: "2026-02-01" }),
      post("c", { date: "2026-01-01" }),
      post("d", { date: "2024-06-01" }),
    ];
    const groups = groupPostsByYear(posts);
    expect(groups.map((g) => g.year)).toEqual([2026, 2025, 2024]);
    expect(groups[0].posts.map((p) => p.slug)).toEqual(["b", "c"]);
  });
});
