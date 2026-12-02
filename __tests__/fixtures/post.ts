import type { PostMeta } from "@/lib/posts";

/** Minimal valid `PostMeta`; title and description derive from the slug. */
export function makePost(overrides: Partial<PostMeta> = {}): PostMeta {
  const slug = overrides.slug ?? "post";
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
