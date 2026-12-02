/**
 * Pure builders for the RSS feed and `llms.txt`. The route handlers are thin
 * adapters; keeping assembly here makes feed output unit-testable and
 * guarantees every URL is built from the canonical origin.
 */
import type { PostMeta } from "@/lib/posts";
import { absoluteUrl, siteConfig } from "@/lib/site";

export function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      case '"':
        return "&quot;";
      default:
        return c;
    }
  });
}

/** RFC 822 date for an ISO calendar date; UTC keeps builds deterministic. */
function toRfc822(isoDate: string): string {
  return new Date(isoDate).toUTCString();
}

function newestDate(posts: PostMeta[]): string {
  const dates = posts.map((p) => p.updated ?? p.date).sort();
  return dates.at(-1) ?? siteConfig.contentUpdated;
}

function rssItem(post: PostMeta): string {
  const url = escapeXml(absoluteUrl(`/blog/${post.slug}`));
  const categories = post.tags
    .map((tag) => `      <category>${escapeXml(tag)}</category>`)
    .join("\n");
  return [
    "    <item>",
    `      <title>${escapeXml(post.title)}</title>`,
    `      <link>${url}</link>`,
    `      <guid isPermaLink="true">${url}</guid>`,
    `      <pubDate>${toRfc822(post.date)}</pubDate>`,
    `      <description>${escapeXml(post.description)}</description>`,
    `      <dc:creator>${escapeXml(siteConfig.name)}</dc:creator>`,
    ...(categories ? [categories] : []),
    "    </item>",
  ].join("\n");
}

export function buildRssXml({ posts }: { posts: PostMeta[] }): string {
  const items = posts.map(rssItem).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(siteConfig.name)}</title>
    <link>${escapeXml(absoluteUrl("/"))}</link>
    <description>${escapeXml(siteConfig.tagline)}</description>
    <language>${siteConfig.language}</language>
    <lastBuildDate>${toRfc822(newestDate(posts))}</lastBuildDate>
    <atom:link href="${escapeXml(absoluteUrl(siteConfig.rss))}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;
}

type LlmsLink = { title: string; path: string; description: string };
type LlmsSeries = LlmsLink & { posts: PostMeta[] };

export function buildLlmsTxt({
  posts,
  pages,
  topics = [],
  series = [],
}: {
  posts: PostMeta[];
  pages: LlmsLink[];
  /** Curated topic hubs, listed between Writing and Pages. */
  topics?: LlmsLink[];
  /** Series pillars with their parts in reading order, listed before Writing. */
  series?: LlmsSeries[];
}): string {
  const link = (title: string, path: string, description: string) =>
    `- [${title}](${absoluteUrl(path)}): ${description}`;
  return [
    `# ${siteConfig.name}`,
    "",
    `> ${siteConfig.description}`,
    "",
    ...(series.length > 0
      ? [
          "## Series",
          "",
          ...series.flatMap((s) => [
            link(s.title, s.path, s.description),
            ...s.posts.map(
              (p, i) =>
                `  ${i + 1}. [${p.title}](${absoluteUrl(`/blog/${p.slug}`)}): ${p.description}`,
            ),
          ]),
          "",
        ]
      : []),
    "## Writing",
    "",
    ...posts.map((p) => link(p.title, `/blog/${p.slug}`, p.description)),
    "",
    ...(topics.length > 0
      ? [
          "## Topics",
          "",
          ...topics.map((t) => link(t.title, t.path, t.description)),
          "",
        ]
      : []),
    "## Pages",
    "",
    ...pages.map((p) => link(p.title, p.path, p.description)),
    "",
    "## Feeds",
    "",
    link("RSS", siteConfig.rss, "Feed of every post"),
    link("Sitemap", "/sitemap.xml", "Every indexable URL"),
    "",
  ].join("\n");
}
