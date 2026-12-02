// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PostMeta } from "@/lib/posts";
import { profile } from "@/lib/profile";
import { absoluteUrl } from "@/lib/site";

const posts = vi.hoisted(() => ({ current: [] as PostMeta[] }));

vi.mock("@/lib/posts", () => ({
  getAllPosts: async () => posts.current,
}));

import { makePost } from "../fixtures/post";

import sitemap from "@/app/sitemap";

const post = (overrides: Partial<PostMeta> & { slug: string }) =>
  makePost(overrides);

function entry(entries: Awaited<ReturnType<typeof sitemap>>, path: string) {
  return entries.find((e) => e.url === absoluteUrl(path));
}

describe("sitemap", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    posts.current = [
      post({ slug: "a", date: "2026-03-01", tags: ["Shared", "Solo", "evaluation"] }),
      post({ slug: "b", date: "2026-02-01", updated: "2026-04-15", tags: ["shared"] }),
    ];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("excludes thin tags and includes hub tags", async () => {
    const entries = await sitemap();
    expect(entry(entries, "/blog/tags/solo")).toBeUndefined();
    expect(entry(entries, "/blog/tags/evaluation")).toBeDefined();
    expect(entry(entries, "/blog/tags/shared")).toBeDefined();
  });

  it("post lastModified prefers updated over date", async () => {
    const entries = await sitemap();
    expect(entry(entries, "/blog/b")?.lastModified).toEqual(new Date("2026-04-15"));
    expect(entry(entries, "/blog/a")?.lastModified).toEqual(new Date("2026-03-01"));
  });

  it("tag lastModified equals the newest tagged post", async () => {
    const entries = await sitemap();
    expect(entry(entries, "/blog/tags/shared")?.lastModified).toEqual(
      new Date("2026-04-15"),
    );
  });

  it("/now lastModified uses profile.now.updated", async () => {
    const entries = await sitemap();
    expect(entry(entries, "/now")?.lastModified).toEqual(
      new Date(profile.now.updated),
    );
  });

  it("lists series pages with lastModified from the newest part", async () => {
    posts.current = [
      post({ slug: "r1", date: "2026-02-01", series: "Production RAG", seriesOrder: 1 }),
      post({ slug: "r2", date: "2026-03-01", updated: "2026-06-10", series: "Production RAG", seriesOrder: 2 }),
      post({ slug: "g1", date: "2026-08-01", series: "Agentic Workflows in Practice", seriesOrder: 1 }),
      post({ slug: "g2", date: "2026-09-01", updated: "2026-09-02", series: "Agentic Workflows in Practice", seriesOrder: 2 }),
    ];
    const entries = await sitemap();
    expect(entry(entries, "/series/production-rag")?.lastModified).toEqual(new Date("2026-06-10"));
    expect(entry(entries, "/series/agentic-workflows")?.lastModified).toEqual(new Date("2026-09-02"));
    expect(entry(entries, "/series")?.lastModified).toEqual(new Date("2026-09-02"));
  });

  it("omits series pages that have no posts", async () => {
    const entries = await sitemap();
    expect(entry(entries, "/series/production-rag")).toBeUndefined();
  });

  it("sitemap output is deterministic across system clocks", async () => {
    vi.setSystemTime(new Date("2030-01-01T00:00:00Z"));
    const first = await sitemap();
    vi.setSystemTime(new Date("2040-06-01T00:00:00Z"));
    const second = await sitemap();
    expect(second).toEqual(first);
  });
});
