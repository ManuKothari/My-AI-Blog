// @vitest-environment node
import { describe, expect, it } from "vitest";
import { getAllPosts } from "@/lib/posts";
import {
  SERIES_DEFINITIONS,
  getAllSeries,
  getSeries,
  getSeriesByName,
  postTrail,
  seriesHref,
  seriesPageTitle,
  seriesPosts,
} from "@/lib/series";
import { TITLE_SUFFIX } from "@/lib/seo";
import { getTopicHub } from "@/lib/topics";
import { makePost } from "../fixtures/post";

const part = (slug: string, order: number, date: string, extra = {}) =>
  makePost({
    slug,
    series: "Production RAG",
    seriesOrder: order,
    date,
    readingTime: 10,
    ...extra,
  });

describe("series definitions against real content", () => {
  it("maps every `series` string used by a post to a defined series", async () => {
    const posts = await getAllPosts();
    const names = new Set<string>(SERIES_DEFINITIONS.map((s) => s.name));
    const used = new Set(posts.flatMap((p) => (p.series ? [p.series] : [])));
    expect([...used].filter((name) => !names.has(name))).toEqual([]);
  });

  it("numbers each series contiguously from 1 with non-decreasing dates", async () => {
    const posts = await getAllPosts();
    for (const series of getAllSeries(posts)) {
      expect(series.posts.map((p) => p.seriesOrder)).toEqual(
        series.posts.map((_, i) => i + 1),
      );
      const dates = series.posts.map((p) => p.date);
      expect(dates).toEqual([...dates].sort());
    }
  });

  it("gives every series a real post list and a defined topic hub", async () => {
    const posts = await getAllPosts();
    for (const series of getAllSeries(posts)) {
      expect(series.posts.length).toBeGreaterThanOrEqual(2);
      expect(getTopicHub(series.topicTag)).toBeDefined();
      expect(series.outcomes.length).toBeGreaterThanOrEqual(3);
    }
  });
});

describe("series search metadata", () => {
  it("fits the title and description budgets for every series", async () => {
    const posts = await getAllPosts();
    for (const series of getAllSeries(posts)) {
      expect(seriesPageTitle(series).length + TITLE_SUFFIX.length).toBeLessThanOrEqual(60);
      expect(series.description.length).toBeGreaterThanOrEqual(140);
      expect(series.description.length).toBeLessThanOrEqual(160);
    }
  });

  it("names the part count in the title and leads with the series name", () => {
    const series = getSeries("production-rag", [
      part("a", 1, "2026-01-01"),
      part("b", 2, "2026-01-02"),
    ])!;
    expect(seriesPageTitle(series)).toBe("Production RAG: 2-part series");
  });
});

describe("postTrail", () => {
  it("runs Home, Series, series name, post for a series part", () => {
    const p = part("p1", 1, "2026-01-01", { title: "Part One" });
    expect(postTrail(p)).toEqual([
      { name: "Home", path: "/" },
      { name: "Series", path: "/series" },
      { name: "Production RAG", path: "/series/production-rag" },
      { name: "Part One", path: "/blog/p1" },
    ]);
  });

  it("runs Home, Writing, post for a standalone post", () => {
    const p = makePost({ slug: "solo", title: "Solo" });
    expect(postTrail(p)).toEqual([
      { name: "Home", path: "/" },
      { name: "Writing", path: "/blog" },
      { name: "Solo", path: "/blog/solo" },
    ]);
  });

  it("falls back to Writing when the series has no pillar page", () => {
    const p = makePost({ slug: "x", title: "X", series: "Unlisted", seriesOrder: 1 });
    expect(postTrail(p).map((i) => i.name)).toEqual(["Home", "Writing", "X"]);
  });
});

describe("series derivation", () => {
  const posts = [
    part("p2", 2, "2026-03-01", { updated: "2026-12-02", readingTime: 7 }),
    part("p1", 1, "2026-02-01", { readingTime: 5 }),
    makePost({ slug: "plain" }),
  ];

  it("orders parts by seriesOrder and aggregates reading time and last updated", () => {
    const series = getSeries("production-rag", posts)!;
    expect(series.posts.map((p) => p.slug)).toEqual(["p1", "p2"]);
    expect(series.totalReadingTime).toBe(12);
    expect(series.lastUpdated).toBe("2026-12-02");
    expect(seriesPosts("production-rag", posts)).toEqual(series.posts);
  });

  it("falls back to date when no part has an update", () => {
    const series = getSeries("production-rag", [posts[1], { ...posts[0], updated: undefined }])!;
    expect(series.lastUpdated).toBe("2026-03-01");
  });

  it("returns undefined for an unknown slug and href stays under /series", () => {
    expect(getSeries("nope", posts)).toBeUndefined();
    expect(seriesHref("production-rag")).toBe("/series/production-rag");
    expect(getSeriesByName("Production RAG")?.slug).toBe("production-rag");
  });

  it("throws when a post names a series with no definition", () => {
    const bad = [makePost({ slug: "x", series: "Mystery Series", seriesOrder: 1 })];
    expect(() => getAllSeries(bad)).toThrow(/Mystery Series/);
  });

  it("throws when seriesOrder has a gap", () => {
    const gap = [part("a", 1, "2026-01-01"), part("c", 3, "2026-01-02")];
    expect(() => getAllSeries(gap)).toThrow(/contiguous/);
  });

  it("throws when dates decrease with seriesOrder", () => {
    const backwards = [part("a", 1, "2026-02-01"), part("b", 2, "2026-01-01")];
    expect(() => getAllSeries(backwards)).toThrow(/date/);
  });
});
