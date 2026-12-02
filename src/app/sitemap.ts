import type { MetadataRoute } from "next";
import { getAllPosts, type PostMeta } from "@/lib/posts";
import { profile } from "@/lib/profile";
import { absoluteUrl, siteConfig } from "@/lib/site";
import { getAllSeries, seriesHref } from "@/lib/series";
import { getTagSummaries, isIndexableTag, normalizeTag, tagHref } from "@/lib/topics";

type Entry = MetadataRoute.Sitemap[number];

/** Newest modification date (`updated`, else `date`) across the given posts. */
function newest(posts: PostMeta[]): string {
  const dates = posts.map((p) => p.updated ?? p.date).sort();
  return dates.at(-1) ?? siteConfig.contentUpdated;
}

/**
 * Every timestamp derives from content, never the build clock, so the output
 * is identical across builds until content changes.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAllPosts();
  const latest = newest(posts);

  const page = (
    path: string,
    lastModified: string,
    changeFrequency: Entry["changeFrequency"],
    priority: number,
  ): Entry => ({
    url: absoluteUrl(path),
    lastModified: new Date(lastModified),
    changeFrequency,
    priority,
  });

  const postEntries = posts.map((p) =>
    page(`/blog/${p.slug}`, p.updated ?? p.date, "monthly", 0.8),
  );

  const tagEntries = getTagSummaries(posts)
    .filter(({ tag, count }) => isIndexableTag(tag, count))
    .map(({ tag }) =>
      page(
        tagHref(tag),
        newest(posts.filter((p) => p.tags.map(normalizeTag).includes(tag))),
        "weekly",
        0.6,
      ),
    );

  const allSeries = getAllSeries(posts);
  const seriesEntries = allSeries.map((s) =>
    page(seriesHref(s.slug), s.lastUpdated, "monthly", 0.9),
  );
  const seriesIndex =
    allSeries.length > 0
      ? [page("/series", newest(allSeries.flatMap((s) => s.posts)), "weekly", 0.9)]
      : [];

  return [
    page("/", latest, "monthly", 1),
    page("/blog", latest, "weekly", 0.9),
    ...seriesIndex,
    ...seriesEntries,
    page("/blog/tags", latest, "weekly", 0.6),
    page("/about", siteConfig.contentUpdated, "monthly", 0.7),
    page("/now", profile.now.updated, "monthly", 0.6),
    page("/projects", siteConfig.contentUpdated, "monthly", 0.7),
    page("/demos", siteConfig.contentUpdated, "monthly", 0.8),
    page("/demos/multimodal", siteConfig.contentUpdated, "monthly", 0.7),
    page("/demos/embeddings", siteConfig.contentUpdated, "monthly", 0.7),
    ...postEntries,
    ...tagEntries,
  ];
}
