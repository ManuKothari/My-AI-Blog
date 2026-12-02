// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PostMeta } from "@/lib/posts";
import { profile } from "@/lib/profile";
import { absoluteUrl } from "@/lib/site";

const posts = vi.hoisted(() => ({ current: [] as PostMeta[] }));

vi.mock("@/lib/posts", () => ({
  getAllPosts: async () => posts.current,
}));

import sitemap from "@/app/sitemap";

function post(overrides: Partial<PostMeta> & { slug: string }): PostMeta {
  return {
    title: overrides.slug,
    description: "d",
    date: "2026-01-01",
    tags: [],
    readingTime: 1,
    wordCount: 100,
    ...overrides,
  };
}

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

  it("sitemap output is deterministic across system clocks", async () => {
    vi.setSystemTime(new Date("2030-01-01T00:00:00Z"));
    const first = await sitemap();
    vi.setSystemTime(new Date("2040-06-01T00:00:00Z"));
    const second = await sitemap();
    expect(second).toEqual(first);
  });
});
