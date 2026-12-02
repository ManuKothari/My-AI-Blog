import type { PostMeta } from "@/lib/posts";

export type SeriesNavigation = {
  name: string;
  parts: PostMeta[];
  index: number;
  prev: PostMeta | null;
  next: PostMeta | null;
};

/** Every tag comparison goes through here so the rule lives in one place. */
function tagKey(tag: string): string {
  return tag.trim().toLowerCase();
}

const byDateDesc = (a: PostMeta, b: PostMeta) =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

/** Orders series parts by `seriesOrder` (unnumbered last), then oldest first. */
function bySeriesPosition(a: PostMeta, b: PostMeta): number {
  const orderA = a.seriesOrder ?? Number.POSITIVE_INFINITY;
  const orderB = b.seriesOrder ?? Number.POSITIVE_INFINITY;
  if (orderA !== orderB) return orderA < orderB ? -1 : 1;
  return -byDateDesc(a, b);
}

/**
 * Picks posts to read next: most shared tags first, then newest, topped up
 * with the newest remaining posts. Same-series posts are skipped because the
 * series navigation already links them.
 */
export function getRelatedPosts(
  current: PostMeta,
  all: PostMeta[],
  limit = 3,
): PostMeta[] {
  const currentTags = new Set(current.tags.map(tagKey));
  const eligible = all.filter(
    (p) =>
      p.slug !== current.slug &&
      !(current.series && p.series === current.series),
  );
  const scored = eligible
    .map((post) => ({
      post,
      score: new Set(post.tags.map(tagKey).filter((t) => currentTags.has(t)))
        .size,
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || byDateDesc(a.post, b.post))
    .map((entry) => entry.post);
  const chosen = new Set(scored);
  const fill = eligible.filter((p) => !chosen.has(p)).sort(byDateDesc);
  return [...scored, ...fill].slice(0, limit);
}

/** Position of `current` within its series, or null when there is no series of two or more parts. */
export function getSeriesNavigation(
  current: PostMeta,
  all: PostMeta[],
): SeriesNavigation | null {
  if (!current.series) return null;
  const parts = all
    .filter((p) => p.series === current.series)
    .sort(bySeriesPosition);
  if (parts.length < 2) return null;
  const index = parts.findIndex((p) => p.slug === current.slug);
  if (index === -1) return null;
  return {
    name: current.series,
    parts,
    index,
    prev: parts[index - 1] ?? null,
    next: parts[index + 1] ?? null,
  };
}

/** Series with at least two parts, the one with the newest part first. */
export function getAllSeries(
  all: PostMeta[],
): { name: string; parts: PostMeta[] }[] {
  const byName = new Map<string, PostMeta[]>();
  for (const post of all) {
    if (!post.series) continue;
    byName.set(post.series, [...(byName.get(post.series) ?? []), post]);
  }
  const newest = (parts: PostMeta[]) =>
    Math.max(...parts.map((p) => new Date(p.date).getTime()));
  return [...byName.entries()]
    .filter(([, parts]) => parts.length >= 2)
    .map(([name, parts]) => ({ name, parts: parts.sort(bySeriesPosition) }))
    .sort((a, b) => newest(b.parts) - newest(a.parts));
}

/** Buckets posts by UTC year, newest year first, keeping input order inside a year. */
export function groupPostsByYear(
  posts: PostMeta[],
): { year: number; posts: PostMeta[] }[] {
  const byYear = new Map<number, PostMeta[]>();
  for (const post of posts) {
    const year = new Date(post.date).getUTCFullYear();
    byYear.set(year, [...(byYear.get(year) ?? []), post]);
  }
  return [...byYear.entries()]
    .sort(([a], [b]) => b - a)
    .map(([year, group]) => ({ year, posts: group }));
}
